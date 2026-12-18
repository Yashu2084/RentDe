const express = require("express");
const propertyController = require("../controllers/property.controller");
const { requireApiAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.get(
  "/properties",
  requireApiAuth("properties:read"),
  propertyController.listProperties
);
router.post(
  "/properties",
  requireApiAuth("properties:write"),
  propertyController.createNewProperty
);
router.get(
  "/properties/:id",
  requireApiAuth("properties:read"),
  propertyController.getProperty
);
router.patch(
  "/properties/:id",
  requireApiAuth("properties:write"),
  propertyController.patchProperty
);
router.get(
  "/properties/:id/units",
  requireApiAuth("properties:read"),
  propertyController.getUnits
);
router.post(
  "/properties/:id/units",
  requireApiAuth("properties:write"),
  propertyController.addUnit
);
router.patch(
  "/units/:unitId",
  requireApiAuth("properties:write"),
  propertyController.patchUnit
);

module.exports = router;
