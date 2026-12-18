const {
  VALID_REPORT_TYPES,
  generateReport,
  exportReportCsv,
  exportReportExcel,
  exportReportPdf,
} = require("../services/report.service");

async function getReport(req, res, next) {
  try {
    const ctx = req.auth;
    const rawType = req.query.type || "monthly_rental_income";
    if (!VALID_REPORT_TYPES.has(rawType)) {
      return res.status(400).json({ error: "Invalid report type" });
    }

    const report = await generateReport(ctx.organization.id, {
      type: rawType,
      dateFrom: req.query.dateFrom || undefined,
      dateTo: req.query.dateTo || undefined,
      propertyId: req.query.propertyId || undefined,
      tenantId: req.query.tenantId || undefined,
      status: req.query.status || undefined,
    });

    const format = req.query.format || "json";
    if (format === "csv") {
      const csv = exportReportCsv(report);
      res.set({
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="rentde-${rawType}.csv"`,
      });
      return res.status(200).send(csv);
    }

    if (format === "xlsx") {
      const buf = await exportReportExcel(report);
      res.set({
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="rentde-${rawType}.xlsx"`,
      });
      return res.status(200).send(buf);
    }

    if (format === "pdf") {
      const buf = await exportReportPdf(report);
      res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="rentde-${rawType}.pdf"`,
      });
      return res.status(200).send(buf);
    }

    return res.json({ report });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getReport,
};
