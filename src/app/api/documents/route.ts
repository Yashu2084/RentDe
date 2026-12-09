import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import {
  listDocumentsWithSignedUrls,
  uploadOrganizationDocument,
} from "@/services/document.service";
import { handleApiError } from "@/lib/utils/api-response";
import { DocumentCategory } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("documents:read");
    const sp = req.nextUrl.searchParams;
    const documents = await listDocumentsWithSignedUrls(ctx.organization.id, {
      category: sp.get("category") ?? undefined,
      propertyId: sp.get("propertyId") ?? undefined,
      tenantId: sp.get("tenantId") ?? undefined,
    });
    return NextResponse.json({ documents });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("documents:write");
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const name =
      (formData.get("name") as string | null)?.trim() || file.name;
    const categoryRaw =
      (formData.get("category") as string | null) || "OTHER";
    const category = Object.values(DocumentCategory).includes(
      categoryRaw as DocumentCategory
    )
      ? (categoryRaw as DocumentCategory)
      : DocumentCategory.OTHER;

    const doc = await uploadOrganizationDocument({
      organizationId: ctx.organization.id,
      userId: ctx.user.id,
      name,
      category,
      mimeType: file.type || "application/octet-stream",
      buffer,
      propertyId: (formData.get("propertyId") as string | null) || null,
      tenantId: (formData.get("tenantId") as string | null) || null,
      tenancyId: (formData.get("tenancyId") as string | null) || null,
      expiryDate: (formData.get("expiryDate") as string | null) || null,
      notes: (formData.get("notes") as string | null) || null,
    });

    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
