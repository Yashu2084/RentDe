const {
  recordPaymentSchema,
  reversePaymentSchema,
} = require("../validators/rent.validator");
const {
  listPayments,
  recordPayment,
  getPaymentDetail,
  reversePayment,
  generatePaymentReceiptPdf,
} = require("../services/payment.service");

async function getPayments(req, res, next) {
  try {
    const ctx = req.auth;
    const payments = await listPayments(ctx.organization.id, {
      propertyId: req.query.propertyId || undefined,
      tenantId: req.query.tenantId || undefined,
      status: req.query.status || undefined,
    });
    return res.json({ payments });
  } catch (err) {
    return next(err);
  }
}

async function createPayment(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = recordPaymentSchema.parse(req.body);
    const payment = await recordPayment(ctx.organization.id, ctx.user.id, parsed);
    return res.status(201).json({ payment });
  } catch (err) {
    return next(err);
  }
}

async function getPayment(req, res, next) {
  try {
    const ctx = req.auth;
    const detail = await getPaymentDetail(ctx.organization.id, req.params.id);
    return res.json(detail);
  } catch (err) {
    return next(err);
  }
}

async function postReversePayment(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = reversePaymentSchema.parse(req.body);
    const payment = await reversePayment(
      ctx.organization.id,
      req.params.id,
      ctx.user.id,
      parsed.reason
    );
    return res.json({ payment });
  } catch (err) {
    return next(err);
  }
}

async function downloadReceipt(req, res, next) {
  try {
    const ctx = req.auth;
    const { buffer, filename } = await generatePaymentReceiptPdf(
      ctx.organization.id,
      req.params.id
    );
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    });
    return res.status(200).send(buffer);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPayments,
  createPayment,
  getPayment,
  postReversePayment,
  downloadReceipt,
};
