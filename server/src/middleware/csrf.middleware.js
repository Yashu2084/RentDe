const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function normalizeHost(rawHost) {
  return String(rawHost || "").trim().toLowerCase();
}

function extractHost(urlString) {
  try {
    return new URL(urlString).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Defense-in-depth CSRF protection for cookie-authenticated endpoints:
 * - Verifies Origin/Referer host matches request Host on state-changing requests.
 * - Rejects simple form/text content-types on non-multipart API endpoints.
 */
function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  // Cron endpoint authenticated with Bearer secret does not rely on cookies
  if (
    req.path === "/jobs/daily" &&
    typeof req.headers.authorization === "string" &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    return next();
  }

  const reqHost = normalizeHost(req.get("x-forwarded-host") || req.get("host"));
  const origin = req.get("origin");
  const referer = req.get("referer");

  if (origin) {
    const originHost = extractHost(origin);
    if (!originHost || (reqHost && originHost !== reqHost)) {
      return res.status(403).json({ error: "Cross-origin request rejected" });
    }
  } else if (referer) {
    const refererHost = extractHost(referer);
    if (!refererHost || (reqHost && refererHost !== reqHost)) {
      return res.status(403).json({ error: "Cross-origin referer rejected" });
    }
  }

  const contentType = (req.get("content-type") || "").toLowerCase();
  if (
    contentType &&
    (contentType.includes("application/x-www-form-urlencoded") ||
      contentType.includes("text/plain"))
  ) {
    return res
      .status(415)
      .json({ error: "Unsupported Content-Type. Use application/json." });
  }

  return next();
}

module.exports = {
  csrfProtection,
};
