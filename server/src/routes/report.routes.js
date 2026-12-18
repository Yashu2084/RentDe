const express = require("express");
const reportController = require("../controllers/report.controller");
const dashboardController = require("../controllers/dashboard.controller");
const notificationController = require("../controllers/notification.controller");
const documentController = require("../controllers/document.controller");
const operationsController = require("../controllers/operations.controller");
const settingsController = require("../controllers/settings.controller");
const { requireApiAuth } = require("../middleware/auth.middleware");
const { singleDocumentUpload } = require("../middleware/upload.middleware");

const router = express.Router();

router.get("/health", dashboardController.health);
router.get(
  "/dashboard",
  requireApiAuth("properties:read"),
  dashboardController.getDashboard
);
router.get(
  "/search",
  requireApiAuth("properties:read"),
  dashboardController.searchWorkspace
);

router.get(
  "/reports",
  requireApiAuth("reports:read"),
  reportController.getReport
);

router.get(
  "/notifications",
  requireApiAuth("notifications:read"),
  notificationController.getNotifications
);
router.post(
  "/notifications",
  requireApiAuth("notifications:write"),
  notificationController.sendNotification
);
router.patch(
  "/notifications",
  requireApiAuth("notifications:write"),
  notificationController.markNotificationsRead
);
router.patch(
  "/notifications/templates",
  requireApiAuth("notifications:write"),
  notificationController.patchTemplate
);

router.get(
  "/documents",
  requireApiAuth("documents:read"),
  documentController.getDocuments
);
router.post(
  "/documents",
  requireApiAuth("documents:write"),
  singleDocumentUpload,
  documentController.uploadDocument
);
router.get(
  "/documents/:id/download",
  requireApiAuth("documents:read"),
  documentController.downloadDocument
);

router.get(
  "/maintenance",
  requireApiAuth("maintenance:read"),
  operationsController.getMaintenance
);
router.post(
  "/maintenance",
  requireApiAuth("maintenance:write"),
  operationsController.postMaintenance
);
router.patch(
  "/maintenance",
  requireApiAuth("maintenance:write"),
  operationsController.patchMaintenance
);

router.get(
  "/expenses",
  requireApiAuth("expenses:read"),
  operationsController.getExpenses
);
router.post(
  "/expenses",
  requireApiAuth("expenses:write"),
  operationsController.postExpense
);

router.get(
  "/settings",
  requireApiAuth("properties:read"),
  settingsController.getSettings
);
router.patch(
  "/settings",
  requireApiAuth("settings:write"),
  settingsController.patchSettings
);

router.post("/jobs/daily", settingsController.runDailyJobs);

module.exports = router;
