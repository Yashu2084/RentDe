const path = require("node:path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const DEV_FALLBACK_AUTH_SECRET = "rentde-dev-fallback-secret";

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET ? process.env.AUTH_SECRET.trim() : "";
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET environment variable must be set (at least 16 characters) in production."
    );
  }
  return secret || DEV_FALLBACK_AUTH_SECRET;
}

function getPort() {
  const parsed = Number(process.env.PORT || 3000);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 3000;
}

function isProduction() {
  return process.env.NODE_ENV === "production";
}

function getAppUrl() {
  return (
    (process.env.APP_URL && process.env.APP_URL.trim()) ||
    (process.env.NEXT_PUBLIC_APP_URL && process.env.NEXT_PUBLIC_APP_URL.trim()) ||
    (process.env.RENDER_EXTERNAL_URL && process.env.RENDER_EXTERNAL_URL.trim()) ||
    `http://localhost:${getPort()}`
  );
}

module.exports = {
  APP_NAME: process.env.APP_NAME || process.env.NEXT_PUBLIC_APP_NAME || "RENTDE",
  APP_TIMEZONE: process.env.APP_TIMEZONE || "Asia/Kolkata",
  APP_CURRENCY: process.env.APP_CURRENCY || "INR",
  APP_LOCALE: process.env.APP_LOCALE || "en-IN",
  SESSION_COOKIE_NAME: "rentde_session",
  SESSION_TTL_DAYS: 14,
  getAuthSecret,
  getPort,
  isProduction,
  getAppUrl,
};
