import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { createRentRevisionSchema } from "@/lib/validations/rent-revision";
import {
  cancelScheduledRevision,
  createRentRevision,
  listRentRevisions,
} from "@/services/rent-revision.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("rent:read");
    const tenancyId = req.nextUrl.searchParams.get("tenancyId") ?? undefined;
    const revisions = await listRentRevisions(ctx.organization.id, tenancyId);
    return NextResponse.json({ revisions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("rent:write");
    const body = await req.json();
    const parsed = createRentRevisionSchema.parse(body);
    const result = await createRentRevision(
      ctx.organization.id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("rent:write");
    const body = await req.json();
    if (!body.revisionId) {
      return NextResponse.json(
        { error: "revisionId is required" },
        { status: 400 }
      );
    }
    const revision = await cancelScheduledRevision(
      ctx.organization.id,
      body.revisionId,
      ctx.user.id
    );
    return NextResponse.json({ revision });
  } catch (error) {
    return handleApiError(error);
  }
}
