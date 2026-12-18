const {
  createPropertySchema,
  updatePropertySchema,
  createUnitSchema,
  updateUnitSchema,
} = require("../validators/property.validator");
const {
  listPropertiesWithMetrics,
  createProperty,
  getPropertyDashboard,
  updateProperty,
  listPropertyUnits,
  createUnit,
  updateUnit,
} = require("../services/property.service");

async function listProperties(req, res, next) {
  try {
    const ctx = req.auth;
    const properties = await listPropertiesWithMetrics(ctx.organization.id, {
      search: req.query.search || undefined,
      type: req.query.type || undefined,
    });
    return res.json({ properties });
  } catch (err) {
    return next(err);
  }
}

async function createNewProperty(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = createPropertySchema.parse(req.body);
    const property = await createProperty(
      ctx.organization.id,
      ctx.user.id,
      parsed
    );
    return res.status(201).json({ property });
  } catch (err) {
    return next(err);
  }
}

async function getProperty(req, res, next) {
  try {
    const ctx = req.auth;
    const dashboard = await getPropertyDashboard(
      ctx.organization.id,
      req.params.id
    );
    return res.json(dashboard);
  } catch (err) {
    return next(err);
  }
}

async function patchProperty(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = updatePropertySchema.parse(req.body);
    const property = await updateProperty(
      ctx.organization.id,
      req.params.id,
      ctx.user.id,
      parsed
    );
    return res.json({ property });
  } catch (err) {
    return next(err);
  }
}

async function getUnits(req, res, next) {
  try {
    const ctx = req.auth;
    const data = await listPropertyUnits(ctx.organization.id, req.params.id);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
}

async function addUnit(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = createUnitSchema.parse(req.body);
    const unit = await createUnit(
      ctx.organization.id,
      req.params.id,
      ctx.user.id,
      parsed
    );
    return res.status(201).json({ unit });
  } catch (err) {
    return next(err);
  }
}

async function patchUnit(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = updateUnitSchema.parse(req.body);
    const unit = await updateUnit(
      ctx.organization.id,
      req.params.unitId,
      ctx.user.id,
      parsed
    );
    return res.json({ unit });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listProperties,
  createNewProperty,
  getProperty,
  patchProperty,
  getUnits,
  addUnit,
  patchUnit,
};
