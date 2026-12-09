import { runDailyAutomationJobs } from "./daily.service";
import { prisma } from "@/lib/prisma";

async function main() {
  const result = await runDailyAutomationJobs();
  console.log("[RENTDE DAILY JOBS]", JSON.stringify(result, null, 2));
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error("[RENTDE DAILY JOBS FAILED]", err);
  await prisma.$disconnect();
  process.exit(1);
});
