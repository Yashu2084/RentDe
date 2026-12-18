const buckets = new Map();
const MAX_BUCKETS_BEFORE_PRUNE = 1000;

function pruneExpiredBuckets(now) {
  if (buckets.size < MAX_BUCKETS_BEFORE_PRUNE) return;
  for (const [k, v] of buckets.entries()) {
    if (v.resetAt <= now) {
      buckets.delete(k);
    }
  }
}

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim();
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
}

function checkRateLimit(key, maxAttempts, windowMs) {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: maxAttempts - 1, resetAt };
  }

  if (existing.count >= maxAttempts) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxAttempts - existing.count),
    resetAt: existing.resetAt,
  };
}

function clearRateLimit(key) {
  buckets.delete(key);
}

function resetRateLimitForTests() {
  buckets.clear();
}

function sendRateLimitExceeded(res, resetAt, message) {
  const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
  return res
    .status(429)
    .set("Retry-After", String(retryAfter))
    .json({ error: message });
}

module.exports = {
  getClientIp,
  checkRateLimit,
  clearRateLimit,
  resetRateLimitForTests,
  sendRateLimitExceeded,
};
