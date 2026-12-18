const express = require("express");
const paymentController = require("../controllers/payment.controller");
const { requireApiAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.get(
  "/",
  requireApiAuth("payments:read"),
  paymentController.getPayments
);
router.post(
  "/",
  requireApiAuth("payments:write"),
  paymentController.createPayment
);
router.get(
  "/:id",
  requireApiAuth("payments:read"),
  paymentController.getPayment
);
router.post(
  "/:id",
  requireApiAuth("payments:reverse"),
  paymentController.postReversePayment
);
router.get(
  "/:id/receipt",
  requireApiAuth("payments:read"),
  paymentController.downloadReceipt
);

module.exports = router;
