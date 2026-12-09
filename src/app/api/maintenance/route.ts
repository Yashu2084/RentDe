import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth";
import {
  createMaintenanceRequest,
  listMaintenanceRequests,
  updateMaintenanceStatus,
} from "@/services/operations.service";
import { handleApiError } from "@/lib/utils/api-response";
import { MaintenancePriority, MaintenanceStatus } from "@prisma/client";

const createMaintenanceSchema = z.object({
  propertyId: z.string().uuid("Select a valid property"),
  unitId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(2, "Issue title is required").max(160),
  description: z.string().trim().min(3, "Description is required").max(2000),
  priority: z.nativeEnum(MaintenancePriority).default(MaintenancePriority.MEDIUM),
  assignedTo: z.string().trim().max(120).optional().nullable(),
  estimatedCost: z.coerce.number().min(0).optional().nullable(),
});

const updateMaintenanceSchema = z.object({
  id: z.string().uuid(),
  status: z.nativeEnum(MaintenanceStatus),
  assignedTo: z.string().trim().max(120).optional().nullable(),
  actualCost: z.coerce.number().min(0).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("maintenance:read");
    const sp = req.nextUrl.searchParams;
    const tickets = await listMaintenanceRequests(ctx.organization.id, {
      status: sp.get("status") ?? undefined,
      propertyId: sp.get("propertyId") ?? undefined,
    });
    return NextResponse.json({ tickets });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("maintenance:write");
    const body = await req.json();
    const parsed = createMaintenanceSchema.parse(body);
    const ticket = await createMaintenanceRequest(
      ctx.organization.id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json({ ticket }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireApiAuth("maintenance:write");
    const body = await req.json();
    const parsed = updateMaintenanceSchema.parse(body);
    const ticket = await updateMaintenanceStatus(
      ctx.organization.id,
      parsed.id,
      ctx.user.id,
      parsed
    );
    return NextResponse.json({ ticket });
  } catch (error) {
    return handleApiError(error);
  }
}
