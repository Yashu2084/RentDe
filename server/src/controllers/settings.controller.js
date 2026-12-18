const { prisma } = require("../config/database");
const { updateOrgSchema } = require("../validators/operations.validator");
const { resolveRequestAuth } = require("../middleware/auth.middleware");
const { runDailyAutomationJobs } = require("../jobs/daily.service");

async function getSettings(req, res, next) {
  try {
    const ctx = req.auth;
    const org = await prisma.organization.findUniqueOrThrow({
      where: { id: ctx.organization.id },
    });
    return res.json({ organization: org, user: ctx.user });
  } catch (err) {
    return next(err);
  }
}

async function patchSettings(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = updateOrgSchema.parse(req.body);
    const org = await prisma.organization.update({
      where: { id: ctx.organization.id },
      data: {
        name: parsed.name,
        businessEmail: parsed.businessEmail || null,
        businessPhone: parsed.businessPhone || null,
        businessAddress: parsed.businessAddress || null,
        gstNumber: parsed.gstNumber || null,
        panNumber: parsed.panNumber || null,
        ...(parsed.autoReminders !== undefined
          ? { autoReminders: parsed.autoReminders }
          : {}),
        ...(parsed.reminderDaysBefore !== undefined
          ? { reminderDaysBefore: parsed.reminderDaysBefore }
          : {}),
      },
    });
    return res.json({ organization: org });
  } catch (err) {
    return next(err);
  }
}

async function runDailyJobs(req, res, next) {
  try {
    const cronHeader = req.get("authorization");
    const expectedSecret = process.env.CRON_SECRET;

    if (expectedSecret && cronHeader === `Bearer ${expectedSecret}`) {
      const result = await runDailyAutomationJobs();
      return res.json(result);
    }

    const ctx = await resolveRequestAuth(req);
    if (!ctx) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const result = await runDailyAutomationJobs(ctx.organization.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getSettings,
  patchSettings,
  runDailyJobs,
};
