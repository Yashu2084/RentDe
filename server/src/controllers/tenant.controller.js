const {
  createTenantSchema,
  updateTenantSchema,
  createTenancyRouteSchema,
  tenancyLifecycleActionSchema,
} = require("../validators/tenant.validator");
const {
  listTenants,
  registerTenant,
  getTenantProfile,
  updateTenant,
  listTenancies,
  createTenancy,
  getTenancyDetail,
  transitionTenancyLifecycle,
} = require("../services/tenant.service");

async function getTenants(req, res, next) {
  try {
    const ctx = req.auth;
    const tenants = await listTenants(ctx.organization.id, {
      search: req.query.search || undefined,
      status: req.query.status || undefined,
    });
    return res.json({ tenants });
  } catch (err) {
    return next(err);
  }
}

async function createNewTenant(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = createTenantSchema.parse(req.body);
    const result = await registerTenant(ctx.organization.id, ctx.user.id, parsed);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getTenant(req, res, next) {
  try {
    const ctx = req.auth;
    const profile = await getTenantProfile(ctx.organization.id, req.params.id);
    return res.json(profile);
  } catch (err) {
    return next(err);
  }
}

async function patchTenant(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = updateTenantSchema.parse(req.body);
    const tenant = await updateTenant(ctx.organization.id, req.params.id, parsed);
    return res.json({ tenant });
  } catch (err) {
    return next(err);
  }
}

async function getTenancies(req, res, next) {
  try {
    const ctx = req.auth;
    const tenancies = await listTenancies(ctx.organization.id, {
      status: req.query.status || undefined,
      propertyId: req.query.propertyId || undefined,
    });
    return res.json({ tenancies });
  } catch (err) {
    return next(err);
  }
}

async function createNewTenancy(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = createTenancyRouteSchema.parse(req.body);
    const tenancy = await createTenancy(ctx.organization.id, ctx.user.id, parsed);
    return res.status(201).json({ tenancy });
  } catch (err) {
    return next(err);
  }
}

async function getTenancy(req, res, next) {
  try {
    const ctx = req.auth;
    const tenancy = await getTenancyDetail(ctx.organization.id, req.params.id);
    return res.json({ tenancy });
  } catch (err) {
    return next(err);
  }
}

async function patchTenancy(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = tenancyLifecycleActionSchema.parse(req.body);
    const tenancy = await transitionTenancyLifecycle(
      ctx.organization.id,
      req.params.id,
      ctx.user.id,
      parsed
    );
    return res.json({ tenancy });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getTenants,
  createNewTenant,
  getTenant,
  patchTenant,
  getTenancies,
  createNewTenancy,
  getTenancy,
  patchTenancy,
};
