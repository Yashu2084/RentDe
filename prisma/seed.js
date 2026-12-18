require("dotenv").config();
const {
  BillingFrequency,
  ExpenseCategory,
  MaintenancePriority,
  MaintenanceStatus,
  NotificationChannel,
  NotificationType,
  PaymentMethod,
  PropertyType,
  UnitStatus,
} = require("@prisma/client");
const { prisma } = require("../server/src/config/database");
const { registerOwnerAccount } = require("../server/src/services/auth.service");
const { createProperty, createUnit } = require("../server/src/services/property.service");
const { registerTenant } = require("../server/src/services/tenant.service");
const { generateMonthlyInvoices } = require("../server/src/services/rent.service");
const { recordPayment } = require("../server/src/services/payment.service");
const { createAndDispatchNotification } = require("../server/src/services/notification.service");
const {
  createExpense,
  createMaintenanceRequest,
} = require("../server/src/services/operations.service");

async function main() {
  const demoEmail = "demo@rentde.in";
  const existing = await prisma.user.findUnique({
    where: { email: demoEmail },
  });

  if (existing) {
    console.log("Demo account already exists:", demoEmail);
    return;
  }

  console.log("Seeding RENTDE demo workspace...");

  const { user, organization } = await registerOwnerAccount({
    name: "Vikramaditya Nair",
    email: demoEmail,
    password: "Demo@12345",
    organizationName: "Nair Estates & Residences",
    phone: "+91 98200 11223",
    isDemo: true,
  });

  const prop1 = await createProperty(organization.id, user.id, {
    name: "Greenview Residency",
    propertyType: PropertyType.APARTMENT,
    addressLine1: "42 Indiranagar 100 Feet Road",
    city: "Bengaluru",
    state: "Karnataka",
    pinCode: "560038",
    numberOfFloors: 4,
    totalUnitsTarget: 4,
    description: "Premium residential apartments near Indiranagar Metro.",
  });

  const prop2 = await createProperty(organization.id, user.id, {
    name: "Koregaon Commercial Plaza",
    propertyType: PropertyType.SHOP,
    addressLine1: "Lane 7, Koregaon Park",
    city: "Pune",
    state: "Maharashtra",
    pinCode: "411001",
    numberOfFloors: 2,
    totalUnitsTarget: 2,
    description: "Boutique ground-floor retail spaces.",
  });

  const unit101 = await createUnit(organization.id, prop1.id, user.id, {
    unitNumber: "A-101",
    floor: "1st Floor",
    unitType: "2 BHK",
    defaultRent: 28000,
    defaultDeposit: 120000,
    status: UnitStatus.VACANT,
  });

  const unit102 = await createUnit(organization.id, prop1.id, user.id, {
    unitNumber: "A-102",
    floor: "1st Floor",
    unitType: "3 BHK",
    defaultRent: 36000,
    defaultDeposit: 150000,
    status: UnitStatus.VACANT,
  });

  await createUnit(organization.id, prop1.id, user.id, {
    unitNumber: "A-201",
    floor: "2nd Floor",
    unitType: "2 BHK",
    defaultRent: 29500,
    defaultDeposit: 120000,
    status: UnitStatus.VACANT,
  });

  const shop1 = await createUnit(organization.id, prop2.id, user.id, {
    unitNumber: "G-01",
    floor: "Ground Floor",
    unitType: "Retail Shop (450 sq.ft)",
    defaultRent: 45000,
    defaultDeposit: 200000,
    status: UnitStatus.VACANT,
  });

  const now = new Date();
  const moveInDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 3, 1)
  )
    .toISOString()
    .slice(0, 10);

  const t1 = await registerTenant(organization.id, user.id, {
    fullName: "Ananya Deshmukh",
    mobileNumber: "+91 98450 22334",
    email: "ananya.deshmukh@example.com",
    tenancy: {
      propertyId: prop1.id,
      unitId: unit101.id,
      monthlyRent: 28000,
      additionalCharges: 1500,
      securityDepositAmount: 120000,
      depositCollected: true,
      rentDueDay: 5,
      billingFrequency: BillingFrequency.MONTHLY,
      occupantsCount: 2,
      moveInDate,
    },
  });

  const t2 = await registerTenant(organization.id, user.id, {
    fullName: "Siddharth Rao",
    mobileNumber: "+91 98451 99887",
    email: "siddharth.rao@example.com",
    tenancy: {
      propertyId: prop1.id,
      unitId: unit102.id,
      monthlyRent: 36000,
      additionalCharges: 2000,
      securityDepositAmount: 150000,
      depositCollected: true,
      rentDueDay: 5,
      billingFrequency: BillingFrequency.MONTHLY,
      occupantsCount: 3,
      moveInDate,
    },
  });

  await registerTenant(organization.id, user.id, {
    fullName: "Blueleaf Roasters LLP",
    mobileNumber: "+91 98220 44556",
    email: "accounts@blueleaf.in",
    tenancy: {
      propertyId: prop2.id,
      unitId: shop1.id,
      monthlyRent: 45000,
      additionalCharges: 0,
      securityDepositAmount: 200000,
      depositCollected: true,
      rentDueDay: 7,
      billingFrequency: BillingFrequency.MONTHLY,
      occupantsCount: 1,
      moveInDate,
    },
  });

  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  await generateMonthlyInvoices({
    organizationId: organization.id,
    userId: user.id,
    year: currentYear,
    month: currentMonth,
  });

  if (t1.tenancy) {
    await recordPayment(organization.id, user.id, {
      tenancyId: t1.tenancy.id,
      amountReceived: 29500,
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: PaymentMethod.UPI,
      transactionReference: "UPI-SEED-001",
      notes: "Current month rent settled via UPI",
    });
  }

  if (t2.tenancy) {
    await recordPayment(organization.id, user.id, {
      tenancyId: t2.tenancy.id,
      amountReceived: 20000,
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      transactionReference: "NEFT-SEED-002",
      notes: "Partial transfer",
    });
  }

  await createMaintenanceRequest(organization.id, user.id, {
    propertyId: prop1.id,
    unitId: unit101.id,
    title: "Kitchen sink mixer valve check",
    description: "Minor pressure fluctuation reported in evening hours.",
    priority: MaintenancePriority.MEDIUM,
    status: MaintenanceStatus.IN_PROGRESS,
    estimatedCost: 1800,
  });

  await createExpense(organization.id, user.id, {
    propertyId: prop1.id,
    category: ExpenseCategory.MAINTENANCE,
    amount: 4500,
    expenseDate: new Date().toISOString().slice(0, 10),
    vendorName: "Metro Elevators & Utilities",
    description: "Monthly common-area lighting and elevator servicing",
  });

  await createAndDispatchNotification({
    organizationId: organization.id,
    userId: user.id,
    tenantId: t1.tenant.id,
    tenancyId: t1.tenancy?.id ?? null,
    type: NotificationType.PAYMENT_CONFIRMATION,
    channel: NotificationChannel.IN_APP,
    recipientName: t1.tenant.fullName,
    recipientAddress: t1.tenant.email,
    subject: "Payment Received",
    message: "Thank you for settling this month's rent via UPI.",
  });

  console.log("Seed complete. Demo login:", demoEmail, "/ Demo@12345");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
