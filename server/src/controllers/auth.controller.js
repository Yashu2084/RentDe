const { prisma, ensureDatabaseAvailable } = require("../config/database");
const { SESSION_COOKIE_NAME } = require("../config/environment");
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
} = require("../validators/auth.validator");
const {
  registerOwnerAccount,
  authenticateOwner,
  createUserSession,
  setSessionCookie,
  clearSessionCookie,
  hashToken,
  verifyEmailToken,
  createPasswordResetToken,
  resetPasswordWithToken,
  changeOwnerPassword,
} = require("../services/auth.service");
const {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
  sendRateLimitExceeded,
} = require("../middleware/rate-limit.middleware");

function ensureJsonObject(req, res) {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    res.status(400).json({ error: "Request body must be a JSON object" });
    return false;
  }
  return true;
}

async function register(req, res, next) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return sendRateLimitExceeded(
        res,
        rl.resetAt,
        "Too many registration attempts. Please try again later."
      );
    }

    if (!ensureJsonObject(req, res)) return;
    const parsed = registerSchema.parse(req.body);

    await ensureDatabaseAvailable();

    const { user, organization } = await registerOwnerAccount(parsed);
    const { rawToken, expires } = await createUserSession({
      userId: user.id,
      activeOrganizationId: organization.id,
      userAgent: req.get("user-agent") || null,
      ipAddress: ip,
    });
    setSessionCookie(res, rawToken, expires);

    return res.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
      organization: {
        id: organization.id,
        name: organization.name,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return sendRateLimitExceeded(
        res,
        ipLimit.resetAt,
        "Too many login attempts. Please wait 15 minutes."
      );
    }

    if (!ensureJsonObject(req, res)) return;
    const parsed = loginSchema.parse(req.body);

    const accountLimit = checkRateLimit(
      `login:acct:${parsed.email}`,
      10,
      15 * 60 * 1000
    );
    if (!accountLimit.allowed) {
      return sendRateLimitExceeded(
        res,
        accountLimit.resetAt,
        "Too many failed attempts for this account. Please wait 15 minutes."
      );
    }

    const user = await authenticateOwner(parsed.email, parsed.password);
    clearRateLimit(`login:acct:${parsed.email}`);

    const { rawToken, expires } = await createUserSession({
      userId: user.id,
      userAgent: req.get("user-agent") || null,
      ipAddress: ip,
    });
    setSessionCookie(res, rawToken, expires);

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res) {
  try {
    const rawToken = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : undefined;
    if (rawToken) {
      await prisma.session
        .deleteMany({ where: { sessionToken: hashToken(rawToken) } })
        .catch(() => {});
    }
    clearSessionCookie(res);
    return res.json({ ok: true });
  } catch {
    clearSessionCookie(res);
    return res.json({ ok: true });
  }
}

async function me(req, res, next) {
  try {
    const ctx = req.auth;
    const unreadNotifications = await prisma.notification.count({
      where: {
        organizationId: ctx.organization.id,
        channel: "IN_APP",
        isRead: false,
      },
    });

    res.set("Cache-Control", "private, no-store");
    return res.json({
      user: ctx.user,
      organization: ctx.organization,
      role: ctx.role,
      unreadNotifications,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const ctx = req.auth;
    const body = req.body || {};

    if (body.action === "change_password") {
      const parsed = changePasswordSchema.parse(body);
      await changeOwnerPassword({
        userId: ctx.user.id,
        currentSessionId: ctx.sessionId,
        currentPassword: parsed.currentPassword,
        newPassword: parsed.newPassword,
      });
      return res.json({ message: "Password updated successfully." });
    }

    const parsed = updateProfileSchema.parse(body);
    const updated = await prisma.user.update({
      where: { id: ctx.user.id },
      data: {
        name: parsed.name,
        phone: parsed.phone ?? null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        emailVerified: true,
      },
    });

    return res.json({ user: updated });
  } catch (err) {
    return next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return sendRateLimitExceeded(
        res,
        rl.resetAt,
        "Too many reset requests. Please try again later."
      );
    }

    const parsed = forgotPasswordSchema.parse(req.body);
    const created = await createPasswordResetToken(parsed.email);

    return res.json({
      message:
        "If an account exists for that email, password reset instructions have been prepared.",
      devResetPath:
        created &&
        process.env.NODE_ENV !== "production" &&
        !process.env.RESEND_API_KEY
          ? `/reset-password?token=${created.rawToken}`
          : undefined,
    });
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`reset:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return sendRateLimitExceeded(
        res,
        rl.resetAt,
        "Too many password reset attempts. Please try again later."
      );
    }

    const parsed = resetPasswordSchema.parse(req.body);
    await resetPasswordWithToken(parsed.token, parsed.password);
    return res.json({ message: "Password has been reset successfully." });
  } catch (err) {
    return next(err);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`verify:${ip}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      return sendRateLimitExceeded(
        res,
        rl.resetAt,
        "Too many verification attempts. Please try again later."
      );
    }

    const token = req.query.token;
    if (!token || typeof token !== "string") {
      return res.status(400).json({ error: "Missing verification token" });
    }
    const result = await verifyEmailToken(token);
    return res.json({ verified: true, email: result.email });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  me,
  updateMe,
  forgotPassword,
  resetPassword,
  verifyEmail,
};
