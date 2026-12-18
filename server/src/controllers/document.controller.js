const { DocumentCategory } = require("@prisma/client");
const { verifySignedDownloadSignature } = require("../utils/storage");
const {
  listDocumentsWithSignedUrls,
  uploadOrganizationDocument,
  getDocumentBuffer,
} = require("../services/document.service");

async function getDocuments(req, res, next) {
  try {
    const ctx = req.auth;
    const documents = await listDocumentsWithSignedUrls(ctx.organization.id, {
      category: req.query.category || undefined,
      propertyId: req.query.propertyId || undefined,
      tenantId: req.query.tenantId || undefined,
    });
    return res.json({ documents });
  } catch (err) {
    return next(err);
  }
}

async function uploadDocument(req, res, next) {
  try {
    const ctx = req.auth;
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "File is required" });
    }

    const body = req.body || {};
    const name =
      (typeof body.name === "string" && body.name.trim()) || file.originalname;
    const categoryRaw =
      (typeof body.category === "string" && body.category) || "OTHER";
    const category = Object.values(DocumentCategory).includes(categoryRaw)
      ? categoryRaw
      : DocumentCategory.OTHER;

    const doc = await uploadOrganizationDocument({
      organizationId: ctx.organization.id,
      userId: ctx.user.id,
      name,
      category,
      mimeType: file.mimetype || "application/octet-stream",
      buffer: file.buffer,
      propertyId: body.propertyId || null,
      tenantId: body.tenantId || null,
      tenancyId: body.tenancyId || null,
      expiryDate: body.expiryDate || null,
      notes: body.notes || null,
    });

    return res.status(201).json({ document: doc });
  } catch (err) {
    return next(err);
  }
}

async function downloadDocument(req, res, next) {
  try {
    const ctx = req.auth;
    const { id } = req.params;
    const expStr = req.query.exp;
    const sig = req.query.sig;

    if (expStr && sig) {
      const valid = verifySignedDownloadSignature(
        id,
        ctx.organization.id,
        Number(expStr),
        String(sig)
      );
      if (!valid) {
        return res
          .status(403)
          .json({ error: "Download link expired or invalid" });
      }
    }

    const { doc, buffer } = await getDocumentBuffer(ctx.organization.id, id);
    res.set({
      "Content-Type": doc.mimeType,
      "Content-Disposition": `attachment; filename="${doc.name.replaceAll('"', "")}"`,
      "Cache-Control": "private, no-store",
    });
    return res.status(200).send(buffer);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDocuments,
  uploadDocument,
  downloadDocument,
};
