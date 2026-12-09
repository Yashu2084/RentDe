import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function getStorageRoot() {
  const configured = process.env.LOCAL_STORAGE_PATH || "./storage";
  const resolved = path.resolve(process.cwd(), configured);
  fs.mkdirSync(resolved, { recursive: true });
  return resolved;
}

export async function savePrivateFile(params: {
  organizationId: string;
  originalName: string;
  buffer: Buffer;
}): Promise<string> {
  const root = getStorageRoot();
  const orgDir = path.join(root, params.organizationId);
  fs.mkdirSync(orgDir, { recursive: true });

  const safeExt = path
    .extname(params.originalName)
    .replace(/[^a-zA-Z0-9.]/g, "")
    .slice(0, 12);
  const key = `${params.organizationId}/${crypto.randomUUID()}${safeExt}`;
  const fullPath = path.join(root, key);
  await fs.promises.writeFile(fullPath, params.buffer);
  return key;
}

export async function readPrivateFile(storageKey: string): Promise<Buffer> {
  const root = getStorageRoot();
  const normalized = path.normalize(storageKey).replace(/^(\.\.(\/|\\|$))+/, "");
  const fullPath = path.resolve(root, normalized);
  if (!fullPath.startsWith(root)) {
    throw new Error("Invalid storage key path");
  }
  return fs.promises.readFile(fullPath);
}

export function createSignedDownloadSignature(
  documentId: string,
  organizationId: string,
  expiresAtUnix: number
): string {
  const secret = process.env.AUTH_SECRET || "rentde-dev-fallback-secret";
  return crypto
    .createHmac("sha256", secret)
    .update(`${documentId}:${organizationId}:${expiresAtUnix}`)
    .digest("hex");
}

export function verifySignedDownloadSignature(
  documentId: string,
  organizationId: string,
  expiresAtUnix: number,
  sig: string
): boolean {
  if (Date.now() / 1000 > expiresAtUnix) return false;
  const expected = createSignedDownloadSignature(
    documentId,
    organizationId,
    expiresAtUnix
  );
  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}
