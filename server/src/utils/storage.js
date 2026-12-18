const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { getAuthSecret } = require("../config/environment");

const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function getStorageRoot() {
  const configured = process.env.LOCAL_STORAGE_PATH || "./storage";
  const resolved = path.resolve(process.cwd(), configured);
  fs.mkdirSync(resolved, { recursive: true });
  return resolved;
}

async function savePrivateFile({ organizationId, originalName, buffer }) {
  const root = getStorageRoot();
  const orgDir = path.join(root, organizationId);
  fs.mkdirSync(orgDir, { recursive: true });

  const safeExt = path
    .extname(originalName)
    .replace(/[^a-zA-Z0-9.]/g, "")
    .slice(0, 12);
  const key = `${organizationId}/${crypto.randomUUID()}${safeExt}`;
  const fullPath = path.join(root, key);
  await fs.promises.writeFile(fullPath, buffer);
  return key;
}

async function readPrivateFile(storageKey) {
  const root = getStorageRoot();
  const normalized = path.normalize(storageKey).replace(/^(\.\.(\/|\\|$))+/, "");
  const fullPath = path.resolve(root, normalized);
  if (!fullPath.startsWith(root)) {
    throw new Error("Invalid storage key path");
  }
  return fs.promises.readFile(fullPath);
}

function createSignedDownloadSignature(documentId, organizationId, expiresAtUnix) {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(`${documentId}:${organizationId}:${expiresAtUnix}`)
    .digest("hex");
}

function verifySignedDownloadSignature(
  documentId,
  organizationId,
  expiresAtUnix,
  sig
) {
  if (Date.now() / 1000 > expiresAtUnix) return false;
  const expected = createSignedDownloadSignature(
    documentId,
    organizationId,
    expiresAtUnix
  );
  if (typeof sig !== "string" || sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

module.exports = {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  savePrivateFile,
  readPrivateFile,
  createSignedDownloadSignature,
  verifySignedDownloadSignature,
};
