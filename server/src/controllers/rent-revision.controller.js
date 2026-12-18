const {
  createRentRevisionSchema,
} = require("../validators/rent-revision.validator");
const {
  listRentRevisions,
  createRentRevision,
  cancelScheduledRevision,
} = require("../services/rent-revision.service");

async function getRentRevisions(req, res, next) {
  try {
    const ctx = req.auth;
    const revisions = await listRentRevisions(
      ctx.organization.id,
      req.query.tenancyId || undefined
    );
    return res.json({ revisions });
  } catch (err) {
    return next(err);
  }
}

async function postRentRevision(req, res, next) {
  try {
    const ctx = req.auth;
    const parsed = createRentRevisionSchema.parse(req.body);
    const result = await createRentRevision(
      ctx.organization.id,
      ctx.user.id,
      parsed
    );
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function patchRentRevision(req, res, next) {
  try {
    const ctx = req.auth;
    if (!req.body?.revisionId) {
      return res.status(400).json({ error: "revisionId is required" });
    }
    const revision = await cancelScheduledRevision(
      ctx.organization.id,
      req.body.revisionId,
      ctx.user.id
    );
    return res.json({ revision });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getRentRevisions,
  postRentRevision,
  patchRentRevision,
};
