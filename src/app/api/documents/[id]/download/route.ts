import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { verifySignedDownloadSignature } from "@/lib/storage";
import { getDocumentBuffer } from "@/services/document.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireApiAuth("documents:read");
    const { id } = await params;

    const expStr = req.nextUrl.searchParams.get("exp");
    const sig = req.nextUrl.searchParams.get("sig");
    if (expStr && sig) {
      const valid = verifySignedDownloadSignature(
        id,
        ctx.organization.id,
        Number(expStr),
        sig
      );
      if (!valid) {
        return NextResponse.json(
          { error: "Download link expired or invalid" },
          { status: 403 }
        );
      }
    }

    const { doc, buffer } = await getDocumentBuffer(ctx.organization.id, id);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType,
        "Content-Disposition": `attachment; filename="${doc.name.replaceAll('"', "")}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
