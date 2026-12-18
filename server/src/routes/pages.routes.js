const path = require("node:path");
const express = require("express");
const {
  requirePageAuth,
  redirectIfAuthenticated,
} = require("../middleware/auth.middleware");

function createPagesRouter(publicDir) {
  const router = express.Router();
  const sendHtml = (file) => (_req, res) => {
    res.sendFile(path.join(publicDir, file));
  };

  // Guest / public routes
  router.get("/", redirectIfAuthenticated, sendHtml("index.html"));
  router.get("/index.html", redirectIfAuthenticated, sendHtml("index.html"));
  router.get("/login", redirectIfAuthenticated, sendHtml("login.html"));
  router.get("/login.html", redirectIfAuthenticated, sendHtml("login.html"));
  router.get("/register", redirectIfAuthenticated, sendHtml("register.html"));
  router.get(
    "/register.html",
    redirectIfAuthenticated,
    sendHtml("register.html")
  );
  router.get("/forgot-password", sendHtml("forgot-password.html"));
  router.get("/forgot-password.html", sendHtml("forgot-password.html"));
  router.get("/reset-password", sendHtml("reset-password.html"));
  router.get("/reset-password.html", sendHtml("reset-password.html"));
  router.get("/privacy", sendHtml("privacy.html"));
  router.get("/privacy.html", sendHtml("privacy.html"));
  router.get("/terms", sendHtml("terms.html"));
  router.get("/terms.html", sendHtml("terms.html"));

  // Protected application pages (server-enforced session redirect to /login)
  const protectedPages = [
    ["/dashboard", "dashboard.html"],
    ["/dashboard.html", "dashboard.html"],
    ["/properties", "properties.html"],
    ["/properties.html", "properties.html"],
    ["/properties/new", "property-new.html"],
    ["/property-new.html", "property-new.html"],
    ["/properties/:id", "property-detail.html"],
    ["/property-detail.html", "property-detail.html"],
    ["/properties/:id/units", "property-units.html"],
    ["/property-units.html", "property-units.html"],
    ["/tenants", "tenants.html"],
    ["/tenants.html", "tenants.html"],
    ["/tenants/new", "tenant-new.html"],
    ["/tenant-new.html", "tenant-new.html"],
    ["/tenants/:id", "tenant-detail.html"],
    ["/tenant-detail.html", "tenant-detail.html"],
    ["/tenancies", "tenancies.html"],
    ["/tenancies.html", "tenancies.html"],
    ["/tenancies/:id", "tenancy-detail.html"],
    ["/tenancy-detail.html", "tenancy-detail.html"],
    ["/rent", "rent.html"],
    ["/rent.html", "rent.html"],
    ["/rent/invoices/:id", "invoice-detail.html"],
    ["/invoice-detail.html", "invoice-detail.html"],
    ["/payments", "payments.html"],
    ["/payments.html", "payments.html"],
    ["/payments/new", "payment-new.html"],
    ["/payment-new.html", "payment-new.html"],
    ["/payments/:id", "payment-detail.html"],
    ["/payment-detail.html", "payment-detail.html"],
    ["/rent-revisions", "rent-revisions.html"],
    ["/rent-revisions.html", "rent-revisions.html"],
    ["/notifications", "notifications.html"],
    ["/notifications.html", "notifications.html"],
    ["/documents", "documents.html"],
    ["/documents.html", "documents.html"],
    ["/maintenance", "maintenance.html"],
    ["/maintenance.html", "maintenance.html"],
    ["/expenses", "expenses.html"],
    ["/expenses.html", "expenses.html"],
    ["/reports", "reports.html"],
    ["/reports.html", "reports.html"],
    ["/settings", "settings.html"],
    ["/settings.html", "settings.html"],
  ];

  for (const [routePath, htmlFile] of protectedPages) {
    router.get(routePath, requirePageAuth, sendHtml(htmlFile));
  }

  return router;
}

module.exports = {
  createPagesRouter,
};
