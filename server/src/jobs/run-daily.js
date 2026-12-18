require("../config/environment");
const { prisma } = require("../config/database");
const { runDailyAutomationJobs } = require("./daily.service");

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
