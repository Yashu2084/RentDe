const { spawn } = require("node:child_process");
const { startLocalPostgres } = require("./local-pg");

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error("Usage: node scripts/with-local-pg.js <command> [...args]");
    process.exit(1);
  }

  const pg = await startLocalPostgres({
    port: Number(process.env.LOCAL_PG_PORT || 55432),
  });

  const env = {
    ...process.env,
    DATABASE_URL: pg.url,
  };

  const cmd =
    process.platform === "win32" && args[0] !== "node" && !args[0].endsWith(".exe")
      ? `${args[0]}.cmd`
      : args[0];

  const child = spawn(cmd, args.slice(1), {
    stdio: "inherit",
    shell: false,
    env,
  });

  child.on("exit", async (code) => {
    await pg.stop();
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
