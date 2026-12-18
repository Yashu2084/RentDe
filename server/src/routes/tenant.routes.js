const express = require("express");
const tenantController = require("../controllers/tenant.controller");
const { requireApiAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.get(
  "/tenants",
  requireApiAuth("tenants:read"),
  tenantController.getTenants
);
router.post(
  "/tenants",
  requireApiAuth("tenants:write"),
  tenantController.createNewTenant
);
router.get(
  "/tenants/:id",
  requireApiAuth("tenants:read"),
  tenantController.getTenant
);
router.patch(
  "/tenants/:id",
  requireApiAuth("tenants:write"),
  tenantController.patchTenant
);

router.get(
  "/tenancies",
  requireApiAuth("tenancies:read"),
  tenantController.getTenancies
);
router.post(
  "/tenancies",
  requireApiAuth("tenancies:write"),
  tenantController.createNewTenancy
);
router.get(
  "/tenancies/:id",
  requireApiAuth("tenancies:read"),
  tenantController.getTenancy
);
router.patch(
  "/tenancies/:id",
  requireApiAuth("tenancies:write"),
  tenantController.patchTenancy
);

module.exports = router;
