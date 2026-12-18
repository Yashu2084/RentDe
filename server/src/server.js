const { getPort, getAuthSecret } = require("./config/environment");
const { prisma } = require("./config/database");
const { createApp } = require("./app");

// Validate required secrets early in production
getAuthSecret();

const app = createApp();
const port = getPort();

const server = app.listen(port, () => {
  console.log(`RENTDE server listening on port ${port}`);
});

async function shutdown(signal) {
  console.log(`[RENTDE] Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect().catch(() => {});
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
