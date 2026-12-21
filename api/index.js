const { createApp } = require("../server/src/app");

const app = createApp({
  publicDir: require("node:path").resolve(process.cwd(), "public"),
});

module.exports = app;
