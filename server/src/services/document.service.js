const { prisma } = require("../config/database");
const { ServiceError } = require("../utils/api-response");
const {
  ALLOWED_UPLOAD_MIME_TYPES,
  createSignedDownloadSignature,
  MAX_UPLOAD_BYTES,
  readPrivateFile,
  savePrivateFile,
} = require("../utils/storage");
const { recordAuditLog } = require("./audit.service");

async function uploadOrganizationDocument(params) {
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(params.mimeType)) {
    throw new ServiceError(
      "Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, DOCX.",
      400
    );
  }
  if (
    params.buffer.byteLength === 0 ||
    params.buffer.byteLength > MAX_UPLOAD_BYTES
  ) {
    throw new ServiceError("File size must be between 1 byte and 10 MB.", 400);
  }

  if (params.propertyId) {
    const p = await prisma.property.findFirst({
      where: { id: params.propertyId, organizationId: params.organizationId },
    });
    if (!p) throw new ServiceError("Property not found in workspace", 404);
  }
  if (params.tenantId) {
    const t = await prisma.tenant.findFirst({
      where: { id: params.tenantId, organizationId: params.organizationId },
    });
    if (!t) throw new ServiceError("Tenant not found in workspace", 404);
  }
  if (params.tenancyId) {
    const ten = await prisma.tenancy.findFirst({
      where: { id: params.tenancyId, organizationId: params.organizationId },
    });
    if (!ten) throw new ServiceError("Tenancy not found in workspace", 404);
  }

  const storageKey = await savePrivateFile({
    organizationId: params.organizationId,
    originalName: params.name,
    buffer: params.buffer,
  });

  const doc = await prisma.document.create({
    data: {
      organizationId: params.organizationId,
      name: params.name.trim(),
      category: params.category,
      storageKey,
      mimeType: params.mimeType,
      sizeBytes: params.buffer.byteLength,
      propertyId: params.propertyId ?? null,
      tenantId: params.tenantId ?? null,
      tenancyId: params.tenancyId ?? null,
      uploadedByUserId: params.userId,
      expiryDate: params.expiryDate ? new Date(params.expiryDate) : null,
      notes: params.notes ?? null,
    },
  });

  await recordAuditLog({
    organizationId: params.organizationId,
    userId: params.userId,
    action: "DOCUMENT_UPLOADED",
    entityType: "Document",
    entityId: doc.id,
    summary: `Uploaded ${doc.category} document: ${doc.name}`,
  });

  return doc;
}

async function listDocumentsWithSignedUrls(organizationId, filters = {}) {
  const docs = await prisma.document.findMany({
    where: {
      organizationId,
      ...(filters?.category && filters.category !== "ALL"
        ? { category: filters.category }
        : {}),
      ...(filters?.propertyId && filters.propertyId !== "ALL"
        ? { propertyId: filters.propertyId }
        : {}),
      ...(filters?.tenantId ? { tenantId: filters.tenantId } : {}),
    },
    include: {
      property: { select: { id: true, name: true } },
      tenant: { select: { id: true, fullName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const exp = Math.floor(Date.now() / 1000) + 3600;
  return docs.map((d) => ({
    ...d,
    downloadUrl: `/api/documents/${d.id}/download?exp=${exp}&sig=${createSignedDownloadSignature(
      d.id,
      organizationId,
      exp
    )}`,
  }));
}

async function getDocumentBuffer(organizationId, documentId) {
  const doc = await prisma.document.findFirst({
    where: { id: documentId, organizationId },
  });
  if (!doc) throw new ServiceError("Document not found", 404);
  const buffer = await readPrivateFile(doc.storageKey);
  return { doc, buffer };
}

module.exports = {
  uploadOrganizationDocument,
  listDocumentsWithSignedUrls,
  getDocumentBuffer,
};
