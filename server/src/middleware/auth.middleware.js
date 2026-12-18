const { SESSION_COOKIE_NAME } = require("../config/environment");
const { getSessionFromToken } = require("../services/auth.service");
const { AuthorizationError } = require("../utils/api-response");
const { hasPermission } = require("../utils/permissions");

async function resolveRequestAuth(req) {
  if (req.auth !== undefined) {
    return req.auth;
  }
  const rawToken = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : undefined;
  const ctx = await getSessionFromToken(rawToken);
  req.auth = ctx;
  return ctx;
}

function attachAuth(req, _res, next) {
  resolveRequestAuth(req)
    .then(() => next())
    .catch(next);
}

function requireApiAuth(requiredPermission) {
  return async (req, _res, next) => {
    try {
      const ctx = await resolveRequestAuth(req);
      if (!ctx) {
        throw new AuthorizationError("Authentication required", 401);
      }
      if (requiredPermission && !hasPermission(ctx.role, requiredPermission)) {
        throw new AuthorizationError(
          "Insufficient permissions for this action",
          403
        );
      }
      req.auth = ctx;
      next();
    } catch (err) {
      next(err);
    }
  };
}

async function requirePageAuth(req, res, next) {
  try {
    const ctx = await resolveRequestAuth(req);
    if (!ctx) {
      return res.redirect(302, "/login");
    }
    req.auth = ctx;
    next();
  } catch (err) {
    next(err);
  }
}

async function redirectIfAuthenticated(req, res, next) {
  try {
    const ctx = await resolveRequestAuth(req);
    if (ctx) {
      return res.redirect(302, "/dashboard");
    }
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  resolveRequestAuth,
  attachAuth,
  requireApiAuth,
  requirePageAuth,
  redirectIfAuthenticated,
};
