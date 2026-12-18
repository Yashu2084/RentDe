const {
  createMaintenanceSchema,
  updateMaintenanceSchema,
  createExpenseSchema,
} = require("../validators/operations.validator");
const {
  listMaintenanceRequests,
  createMaintenanceRequest,
  updateMaintenanceStatus,
  getExpensesAndNoiSummary,
  createExpense,
} = require("../services/operations.service");

async function getMaintenance(req, res, next) {
  try {
    const ctx = req.auth;
    const tickets = await listMaintenanceRequests(ctx.organization.id, {
      status: req.query.status || undefined,
      propertyId: req.query.propertyId || undefined,
    });
    return res.json({ tickets });
  } catch (err) {
    return next(err);
  }
}

async function postMaintenance(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = createMaintenanceSchema.parse(req.body);
    const ticket = await createMaintenanceRequest(
      ctx.organization.id,
      ctx.user.id,
      parsed
    );
    return res.status(201).json({ ticket });
  } catch (err) {
    return next(err);
  }
}

async function patchMaintenance(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = updateMaintenanceSchema.parse(req.body);
    const ticket = await updateMaintenanceStatus(
      ctx.organization.id,
      parsed.id,
      ctx.user.id,
      parsed
    );
    return res.json({ ticket });
  } catch (err) {
    return next(err);
  }
}

async function getExpenses(req, res, next) {
  try {
    const ctx = req.auth;
    const summary = await getExpensesAndNoiSummary(
      ctx.organization.id,
      req.query.propertyId || undefined
    );
    return res.json(summary);
  } catch (err) {
    return next(err);
  }
}

async function postExpense(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = createExpenseSchema.parse(req.body);
    const expense = await createExpense(
      ctx.organization.id,
      ctx.user.id,
      parsed
    );
    return res.status(201).json({ expense });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMaintenance,
  postMaintenance,
  patchMaintenance,
  getExpenses,
  postExpense,
};
