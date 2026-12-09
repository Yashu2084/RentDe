import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/auth";
import { DEFAULT_NOTIFICATION_TEMPLATES } from "../src/services/auth.service";
import { createProperty, createUnit } from "../src/services/property.service";
import {
  registerTenant,
  transitionTenancyLifecycle,
} from "../src/services/tenant.service";
import { generateMonthlyInvoices } from "../src/services/rent.service";
import { recordPayment } from "../src/services/payment.service";
import {
  createExpense,
  createMaintenanceRequest,
} from "../src/services/operations.service";
import { addDaysIST, addMonthsIST, nowIST } from "../src/lib/utils/date";

async function main() {
  const demoEmail = "demo-owner@rentde.local";
  const existing = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (existing) {
    console.log("[SEED] RENTDE Demo Workspace already seeded.");
    return;
  }

  const passwordHash = await hashPassword("DemoOwner@2026!");
  const user = await prisma.user.create({
    data: {
      name: "Vikramaditya Rao",
      email: demoEmail,
      phone: "+91 98000 11111",
      emailVerified: new Date(),
      passwordHash,
    },
  });

  const org = await prisma.organization.create({
    data: {
      name: "RENTDE Demo Workspace",
      slug: "rentde-demo-workspace",
      country: "India",
      currency: "INR",
      timezone: "Asia/Kolkata",
      dateFormat: "DD/MM/YYYY",
      businessEmail: demoEmail,
      businessPhone: "+91 98000 11111",
      businessAddress: "Indiranagar 100 Feet Road, Bengaluru 560038",
      isDemo: true,
    },
  });

  await prisma.organizationMember.create({
    data: {
      organizationId: org.id,
      userId: user.id,
      role: "OWNER",
      isDefault: true,
    },
  });

  await prisma.notificationTemplate.createMany({
    data: DEFAULT_NOTIFICATION_TEMPLATES.map((t) => ({
      ...t,
      organizationId: org.id,
      isDefault: true,
      isActive: true,
    })),
  });

  // 3 Properties
  const green = await createProperty(org.id, user.id, {
    name: "Green Residency",
    propertyType: "RESIDENTIAL_BUILDING",
    addressLine1: "42, 4th Cross, Indiranagar",
    city: "Bengaluru",
    state: "Karnataka",
    pinCode: "560038",
    numberOfFloors: 3,
    totalUnitsTarget: 4,
  });

  const sunrise = await createProperty(org.id, user.id, {
    name: "Sunrise Apartments",
    propertyType: "APARTMENT",
    addressLine1: "18 Koregaon Park Lane 4",
    city: "Pune",
    state: "Maharashtra",
    pinCode: "411001",
    numberOfFloors: 4,
    totalUnitsTarget: 4,
  });

  const commercial = await createProperty(org.id, user.id, {
    name: "City Commercial Complex",
    propertyType: "COMMERCIAL_BUILDING",
    addressLine1: "210 MG Road",
    city: "Jaipur",
    state: "Rajasthan",
    pinCode: "302001",
    numberOfFloors: 2,
    totalUnitsTarget: 4,
  });

  // 12 Units (4 per property)
  const units = [];
  for (let i = 1; i <= 4; i++) {
    units.push(
      await createUnit(org.id, green.id, user.id, {
        unitNumber: `F0${i}`,
        floor: i <= 2 ? "1st" : "2nd",
        unitType: "2 BHK",
        defaultRent: 15000 + i * 1000,
        defaultDeposit: 45000,
        status: "VACANT",
        allowSharedOccupancy: false,
      })
    );
  }
  for (let i = 1; i <= 4; i++) {
    units.push(
      await createUnit(org.id, sunrise.id, user.id, {
        unitNumber: `S10${i}`,
        floor: "1st",
        unitType: "3 BHK",
        defaultRent: 22000 + i * 1000,
        defaultDeposit: 60000,
        status: "VACANT",
        allowSharedOccupancy: false,
      })
    );
  }
  for (let i = 1; i <= 4; i++) {
    units.push(
      await createUnit(org.id, commercial.id, user.id, {
        unitNumber: `C0${i}`,
        floor: "Ground",
        unitType: "Shop",
        defaultRent: 30000,
        defaultDeposit: 90000,
        status: "VACANT",
        allowSharedOccupancy: false,
      })
    );
  }

  const now = nowIST();
  const prevMonth = addMonthsIST(now, -1);
  const pastMoveIn = new Date(now.getFullYear(), now.getMonth() - 2, 1)
    .toISOString()
    .slice(0, 10);

  // 8 Active Tenants, 1 Notice Given (moving out), 1 Upcoming, 2 Vacant units
  const demoTenants = [
    { name: "Rahul Deshmukh", phone: "9810100001", unitIdx: 0, propId: green.id },
    { name: "Priya Nair", phone: "9810100002", unitIdx: 1, propId: green.id },
    { name: "Arjun Mehta", phone: "9810100003", unitIdx: 2, propId: green.id },
    { name: "Sneha Kapoor", phone: "9810100004", unitIdx: 4, propId: sunrise.id },
    { name: "Rohan Joshi", phone: "9810100005", unitIdx: 5, propId: sunrise.id },
    { name: "Kavita Iyer", phone: "9810100006", unitIdx: 6, propId: sunrise.id },
    { name: "Apex Diagnostics", phone: "9810100007", unitIdx: 8, propId: commercial.id },
    { name: "Metro Stationery", phone: "9810100008", unitIdx: 9, propId: commercial.id },
  ];

  const createdTenancies: string[] = [];
  for (const dt of demoTenants) {
    const unit = units[dt.unitIdx];
    const { tenancy } = await registerTenant(org.id, user.id, {
      fullName: dt.name,
      mobileNumber: dt.phone,
      email: `${dt.name.toLowerCase().replace(/\s+/g, ".")}@demo.rentde.local`,
      tenancy: {
        propertyId: dt.propId,
        unitId: unit.id,
        monthlyRent: Number(unit.defaultRent),
        securityDepositAmount: Number(unit.defaultDeposit),
        depositCollected: true,
        moveInDate: pastMoveIn,
        rentDueDay: 5,
        agreementStartDate: pastMoveIn,
        agreementEndDate: addDaysIST(now, 25).toISOString().slice(0, 10),
      },
    });
    if (tenancy) createdTenancies.push(tenancy.id);
  }

  // 1 Tenant moving out (Notice Given) on unit index 3
  const noticeUnit = units[3];
  const { tenancy: noticeTenancy } = await registerTenant(org.id, user.id, {
    fullName: "Ananya Sen",
    mobileNumber: "9810100009",
    tenancy: {
      propertyId: green.id,
      unitId: noticeUnit.id,
      monthlyRent: Number(noticeUnit.defaultRent),
      securityDepositAmount: Number(noticeUnit.defaultDeposit),
      moveInDate: pastMoveIn,
    },
  });
  await transitionTenancyLifecycle(org.id, noticeTenancy!.id, user.id, {
    action: "RECORD_NOTICE",
    noticeGivenDate: now.toISOString().slice(0, 10),
    expectedMoveOutDate: addDaysIST(now, 15).toISOString().slice(0, 10),
  });

  // 1 Upcoming tenant on unit index 7
  const upcomingUnit = units[7];
  await registerTenant(org.id, user.id, {
    fullName: "Siddharth Rao",
    mobileNumber: "9810100010",
    tenancy: {
      propertyId: sunrise.id,
      unitId: upcomingUnit.id,
      monthlyRent: Number(upcomingUnit.defaultRent),
      securityDepositAmount: Number(upcomingUnit.defaultDeposit),
      moveInDate: addDaysIST(now, 10).toISOString().slice(0, 10),
    },
  });

  // Units 10 & 11 remain VACANT (2 vacant units)

  // Generate invoices for previous & current month
  const prevD = new Date(prevMonth);
  await generateMonthlyInvoices({
    organizationId: org.id,
    userId: user.id,
    year: prevD.getFullYear(),
    month: prevD.getMonth() + 1,
  });
  await generateMonthlyInvoices({
    organizationId: org.id,
    userId: user.id,
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  });

  // Record full, partial, and advance payments
  await recordPayment(org.id, user.id, {
    tenancyId: createdTenancies[0],
    amountReceived: 16000,
    paymentDate: now,
    paymentMethod: "UPI",
    transactionReference: "UPI-DEMO-101",
  });
  await recordPayment(org.id, user.id, {
    tenancyId: createdTenancies[1],
    amountReceived: 10000,
    paymentDate: now,
    paymentMethod: "NEFT",
    transactionReference: "NEFT-DEMO-102",
  });
  await recordPayment(org.id, user.id, {
    tenancyId: createdTenancies[6],
    amountReceived: 75000,
    paymentDate: now,
    paymentMethod: "BANK_TRANSFER",
    transactionReference: "RTGS-DEMO-103",
  });

  await createMaintenanceRequest(org.id, user.id, {
    propertyId: green.id,
    unitId: units[0].id,
    title: "Solar water heater valve check",
    description: "Routine pressure valve inspection requested by tenant.",
    priority: "MEDIUM",
    assignedTo: "Kiran Plumbing",
    estimatedCost: 1200,
  });

  await createExpense(org.id, user.id, {
    propertyId: green.id,
    category: "CLEANING",
    amount: 4500,
    expenseDate: now,
    vendorName: "CleanCare Services",
    description: "Common staircase and overhead tank cleaning",
  });

  console.log("[SEED] RENTDE Demo Workspace seeded successfully.");
}

main()
  .catch((e) => {
    console.error("[SEED ERROR]", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
