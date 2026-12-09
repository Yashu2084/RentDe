import { NextRequest, NextResponse } from "next/server";
import { getCurrentAuth } from "@/lib/auth";
import { runDailyAutomationJobs } from "@/jobs/daily.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function POST(req: NextRequest) {
  try {
    const cronHeader = req.headers.get("authorization");
    const expectedSecret = process.env.CRON_SECRET;

    if (expectedSecret && cronHeader === `Bearer ${expectedSecret}`) {
      const result = await runDailyAutomationJobs();
      return NextResponse.json(result);
    }

    const ctx = await getCurrentAuth();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await runDailyAutomationJobs(ctx.organization.id);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
