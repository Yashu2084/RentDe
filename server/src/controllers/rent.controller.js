const {
  generateRentInvoicesSchema,
  invoiceAdjustmentSchema,
} = require("../validators/rent.validator");
const {
  listInvoices,
  generateMonthlyInvoices,
  getInvoiceDetail,
  adjustOrWaiveInvoice,
} = require("../services/rent.service");

async function getInvoices(req, res, next) {
  try {
    const ctx = req.auth;
    const invoices = await listInvoices(ctx.organization.id, {
      status: req.query.status || undefined,
      propertyId: req.query.propertyId || undefined,
      tenantId: req.query.tenantId || undefined,
      periodKey: req.query.periodKey || undefined,
    });
    return res.json({ invoices });
  } catch (err) {
    return next(err);
  }
}

async function generateInvoices(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = generateRentInvoicesSchema.parse(req.body);
    const result = await generateMonthlyInvoices({
      organizationId: ctx.organization.id,
      userId: ctx.user.id,
      year: parsed.year,
      month: parsed.month,
      tenancyId: parsed.tenancyId,
    });
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getInvoice(req, res, next) {
  try {
    const ctx = req.auth;
    const invoice = await getInvoiceDetail(ctx.organization.id, req.params.id);
    return res.json({ invoice });
  } catch (err) {
    return next(err);
  }
}

async function patchInvoice(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = invoiceAdjustmentSchema.parse(req.body);
    const invoice = await adjustOrWaiveInvoice(
      ctx.organization.id,
      req.params.id,
      ctx.user.id,
      parsed
    );
    return res.json({ invoice });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getInvoices,
  generateInvoices,
  getInvoice,
  patchInvoice,
};
