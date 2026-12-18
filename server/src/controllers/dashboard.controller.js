const { ensureDatabaseAvailable } = require("../config/database");
const { sanitizeDiagnosticMessage } = require("../utils/api-response");
const {
  getOwnerDashboardData,
  globalWorkspaceSearch,
} = require("../services/dashboard.service");

async function health(_req, res) {
  try {
    await ensureDatabaseAvailable();
    res.set("Cache-Control", "no-store");
    return res.json({ status: "ok", database: "connected" });
  } catch (err) {
    const summary =
      err instanceof Error
        ? `${err.name}: ${sanitizeDiagnosticMessage(err.message)}`
        : "DatabaseConnectionError";
    console.error("[HEALTHCHECK]", summary);
    res.set("Cache-Control", "no-store");
    return res.status(503).json({ status: "error", database: "disconnected" });
  }
}

async function getDashboard(req, res, next) {
  try {
    const ctx = req.auth;
    const data = await getOwnerDashboardData(ctx.organization.id, {
      range: req.query.range || "current_month",
      from: req.query.from || undefined,
      to: req.query.to || undefined,
      propertyId: req.query.propertyId || undefined,
    });
    return res.json(data);
  } catch (err) {
    return next(err);
  }
}

async function searchWorkspace(req, res, next) {
  try {
    const ctx = req.auth;
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const results = await globalWorkspaceSearch(ctx.organization.id, q);
    return res.json(results);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  health,
  getDashboard,
  searchWorkspace,
};
