const { ScheduledJobStatus } = require("@prisma/client");
const { prisma } = require("../config/database");
const {
  generateMonthlyInvoices,
  markOverdueInvoices,
} = require("../services/rent.service");
const {
  createAndDispatchNotification,
  processDueScheduledNotifications,
} = require("../services/notification.service");
const {
  addDaysIST,
  formatDateIN,
  nowIST,
  startOfDayIST,
} = require("../utils/date");

async function runDailyAutomationJobs(organizationIdFilter) {
  const now = nowIST();
  const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
  const runKey = organizationIdFilter
    ? `${dateKey}:${organizationIdFilter}`
    : dateKey;

  const existing = await prisma.scheduledJob.findUnique({
    where: { jobName_runKey: { jobName: "daily-automation", runKey } },
  });

  if (existing && existing.status === ScheduledJobStatus.SUCCEEDED) {
    return {
      skipped: true,
      reason: "Already succeeded for today",
      job: existing,
    };
  }

  const job = existing
    ? await prisma.scheduledJob.update({
        where: { id: existing.id },
        data: {
          status: ScheduledJobStatus.RUNNING,
          attempts: existing.attempts + 1,
          startedAt: new Date(),
        },
      })
    : await prisma.scheduledJob.create({
        data: {
          organizationId: organizationIdFilter ?? null,
          jobName: "daily-automation",
          runKey,
          status: ScheduledJobStatus.RUNNING,
        },
      });

  try {
    const orgs = await prisma.organization.findMany({
      where: organizationIdFilter ? { id: organizationIdFilter } : undefined,
      select: { id: true, name: true },
    });

    let totalInvoicesCreated = 0;
    let totalOverdueMarked = 0;
    let totalAgreementAlerts = 0;
    let totalMoveAlerts = 0;

    const todayStart = startOfDayIST(new Date());
    const in60Days = addDaysIST(todayStart, 60);
    const in30Days = addDaysIST(todayStart, 30);
    const in7Days = addDaysIST(todayStart, 7);

    for (const org of orgs) {
      const gen = await generateMonthlyInvoices({
        organizationId: org.id,
        year: now.getFullYear(),
        month: now.getMonth() + 1,
      });
      totalInvoicesCreated += gen.createdCount;

      totalOverdueMarked += await markOverdueInvoices(org.id);

      const agreements = await prisma.agreement.findMany({
        where: {
          organizationId: org.id,
          status: { in: ["ACTIVE", "EXPIRING_SOON"] },
          endDate: { gte: todayStart, lte: in60Days },
        },
        include: {
          tenant: { select: { id: true, fullName: true } },
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
      });

      for (const ag of agreements) {
        const sendAlert = async (thresholdLabel) => {
          await createAndDispatchNotification({
            organizationId: org.id,
            tenantId: ag.tenantId,
            tenancyId: ag.tenancyId,
            type: "AGREEMENT_EXPIRY",
            channel: "IN_APP",
            recipientName: "Workspace Owner",
            subject: `Agreement expiring in ${thresholdLabel}`,
            message: `Rental agreement for ${ag.tenant.fullName} at ${ag.property.name}, Unit ${ag.unit.unitNumber}, expires on ${formatDateIN(ag.endDate)}.`,
          });
          totalAgreementAlerts += 1;
        };

        if (ag.endDate <= in7Days && !ag.reminder7SentAt) {
          await sendAlert("7 days");
          await prisma.agreement.update({
            where: { id: ag.id },
            data: { reminder7SentAt: new Date(), status: "EXPIRING_SOON" },
          });
        } else if (ag.endDate <= in30Days && !ag.reminder30SentAt) {
          await sendAlert("30 days");
          await prisma.agreement.update({
            where: { id: ag.id },
            data: { reminder30SentAt: new Date(), status: "EXPIRING_SOON" },
          });
        } else if (ag.endDate <= in60Days && !ag.reminder60SentAt) {
          await sendAlert("60 days");
          await prisma.agreement.update({
            where: { id: ag.id },
            data: { reminder60SentAt: new Date(), status: "EXPIRING_SOON" },
          });
        }
      }

      const upcomingMoves = await prisma.tenancy.findMany({
        where: {
          organizationId: org.id,
          OR: [
            { status: "UPCOMING", moveInDate: { gte: todayStart, lte: in7Days } },
            {
              status: { in: ["NOTICE_GIVEN", "VACATING"] },
              expectedMoveOutDate: { gte: todayStart, lte: in7Days },
            },
          ],
        },
        include: {
          tenant: { select: { fullName: true } },
          property: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
      });

      for (const mv of upcomingMoves) {
        const isMoveIn = mv.status === "UPCOMING";
        await createAndDispatchNotification({
          organizationId: org.id,
          tenantId: mv.tenantId,
          tenancyId: mv.id,
          type: isMoveIn ? "UPCOMING_MOVE_IN" : "UPCOMING_MOVE_OUT",
          channel: "IN_APP",
          recipientName: "Workspace Owner",
          subject: isMoveIn ? "Upcoming Move-In" : "Upcoming Move-Out",
          message: `${mv.tenant.fullName} (${mv.property.name} Unit ${mv.unit.unitNumber}) ${
            isMoveIn
              ? `moves in on ${formatDateIN(mv.moveInDate)}`
              : `moves out on ${formatDateIN(mv.expectedMoveOutDate)}`
          }.`,
        });
        totalMoveAlerts += 1;
      }
    }

    const scheduledNotificationsSent = await processDueScheduledNotifications(
      organizationIdFilter
    );

    const summary = {
      organizationsProcessed: orgs.length,
      totalInvoicesCreated,
      totalOverdueMarked,
      totalAgreementAlerts,
      totalMoveAlerts,
      scheduledNotificationsSent,
    };

    const completed = await prisma.scheduledJob.update({
      where: { id: job.id },
      data: {
        status: ScheduledJobStatus.SUCCEEDED,
        resultSummary: summary,
        completedAt: new Date(),
      },
    });

    return { skipped: false, summary, job: completed };
  } catch (err) {
    await prisma.scheduledJob.update({
      where: { id: job.id },
      data: {
        status: ScheduledJobStatus.FAILED,
        lastError: err instanceof Error ? err.message : String(err),
      },
    });
    throw err;
  }
}

module.exports = {
  runDailyAutomationJobs,
};
