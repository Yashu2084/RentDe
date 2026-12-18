const express = require("express");
const rentController = require("../controllers/rent.controller");
const rentRevisionController = require("../controllers/rent-revision.controller");
const { requireApiAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.get(
  "/rent/invoices",
  requireApiAuth("rent:read"),
  rentController.getInvoices
);
router.post(
  "/rent/invoices",
  requireApiAuth("rent:write"),
  rentController.generateInvoices
);
router.get(
  "/rent/invoices/:id",
  requireApiAuth("rent:read"),
  rentController.getInvoice
);
router.patch(
  "/rent/invoices/:id",
  requireApiAuth("rent:write"),
  rentController.patchInvoice
);

router.get(
  "/rent-revisions",
  requireApiAuth("rent:read"),
  rentRevisionController.getRentRevisions
);
router.post(
  "/rent-revisions",
  requireApiAuth("rent:write"),
  rentRevisionController.postRentRevision
);
router.patch(
  "/rent-revisions",
  requireApiAuth("rent:write"),
  rentRevisionController.patchRentRevision
);

module.exports = router;
