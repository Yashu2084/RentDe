const path = require("node:path");
const express = require("express");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");

const { csrfProtection } = require("./middleware/csrf.middleware");
const { errorHandler } = require("./middleware/error.middleware");
const authRoutes = require("./routes/auth.routes");
const propertyRoutes = require("./routes/property.routes");
const tenantRoutes = require("./routes/tenant.routes");
const rentRoutes = require("./routes/rent.routes");
const paymentRoutes = require("./routes/payment.routes");
const reportAndOpsRoutes = require("./routes/report.routes");
const { createPagesRouter } = require("./routes/pages.routes");

function createApp(options = {}) {
  const app = express();
  const publicDir =
    options.publicDir || path.resolve(process.cwd(), "public");

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          imgSrc: ["'self'", "data:", "blob:", "https://images.unsplash.com"],
          fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'self'"],
          upgradeInsecureRequests: null,
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: "2mb" }));

  // Pages router (runs auth redirects before static serving of HTML files)
  app.use("/", createPagesRouter(publicDir));

  // Static assets (CSS, JS, images, logos, icons)
  app.use(
    express.static(publicDir, {
      index: false,
      extensions: false,
      maxAge: process.env.NODE_ENV === "production" ? "1d" : 0,
    })
  );

  // API CSRF origin/content-type guard
  app.use("/api", csrfProtection);

  // API routes
  app.use("/api/auth", authRoutes);
  app.use("/api", propertyRoutes);
  app.use("/api", tenantRoutes);
  app.use("/api", rentRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api", reportAndOpsRoutes);

  // API 404 fallback
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found" });
  });

  // Page 404 fallback
  app.use((_req, res) => {
    res.status(404).sendFile(path.join(publicDir, "404.html"), (err) => {
      if (err) {
        res.status(404).send("Page not found");
      }
    });
  });

  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp,
};
