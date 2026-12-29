import { apiGet } from "./api.js";
import { initAppShell } from "./navigation.js";
import { escapeHtml, initIcons } from "./format.js";

const REPORT_TYPES = [
  { value: "monthly_rental_income", label: "1. Monthly Rental Income" },
  { value: "annual_rental_income", label: "2. Annual Rental Income" },
  { value: "property_wise_income", label: "3. Property-wise Income & NOI" },
  { value: "tenant_payment_history", label: "4. Tenant-wise Payment History" },
  { value: "outstanding_rent", label: "5. Outstanding Rent" },
  { value: "overdue_rent", label: "6. Overdue Rent" },
  { value: "occupancy", label: "7. Occupancy" },
  { value: "vacant_units", label: "8. Vacant Units" },
  { value: "security_deposits", label: "9. Security Deposits" },
  { value: "rent_revisions", label: "10. Rent Revisions" },
  { value: "tenant_movements", label: "11. Tenant Movements" },
  { value: "property_expenses", label: "12. Property Expenses" },
];

async function renderReportsPage() {
  await initAppShell({ activePath: "/reports" });
  const { properties } = await apiGet("/api/properties");

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Financial &amp; Operational Reports</h1>
          <p class="page-header-desc">Generate real-time accounting reports and export to PDF, Excel, or CSV.</p>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Report Builder &amp; Export</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <a id="export-pdf" href="#" class="btn btn-outline btn-sm"><i data-lucide="download" style="width:14px;height:14px;"></i>PDF</a>
            <a id="export-xlsx" href="#" class="btn btn-outline btn-sm"><i data-lucide="download" style="width:14px;height:14px;"></i>Excel (.xlsx)</a>
            <a id="export-csv" href="#" class="btn btn-primary btn-sm"><i data-lucide="download" style="width:14px;height:14px;"></i>CSV</a>
          </div>
        </div>
        <div class="card-content form-grid-4">
          <div>
            <label for="rep-type" class="form-label">Report Type</label>
            <select id="rep-type" class="form-select">
              ${REPORT_TYPES.map(
                (rt) => `<option value="${rt.value}">${escapeHtml(rt.label)}</option>`
              ).join("")}
            </select>
          </div>
          <div>
            <label for="rep-prop" class="form-label">Property</label>
            <select id="rep-prop" class="form-select">
              <option value="ALL">All Properties</option>
              ${properties
                .map(
                  (p) =>
                    `<option value="${p.id}">${escapeHtml(p.name)}</option>`
                )
                .join("")}
            </select>
          </div>
          <div>
            <label for="rep-from" class="form-label">From Date</label>
            <input id="rep-from" type="date" class="form-input" />
          </div>
          <div>
            <label for="rep-to" class="form-label">To Date</label>
            <input id="rep-to" type="date" class="form-input" />
          </div>
        </div>
      </div>

      <div id="report-output"></div>
    </div>
  `;

  function buildQuery() {
    const type = document.getElementById("rep-type").value;
    const propertyId = document.getElementById("rep-prop").value;
    const dateFrom = document.getElementById("rep-from").value;
    const dateTo = document.getElementById("rep-to").value;
    const p = new URLSearchParams({ type });
    if (propertyId && propertyId !== "ALL") p.set("propertyId", propertyId);
    if (dateFrom) p.set("dateFrom", dateFrom);
    if (dateTo) p.set("dateTo", dateTo);
    return p.toString();
  }

  async function refreshReport() {
    const qs = buildQuery();
    document.getElementById("export-pdf").href = `/api/reports?${qs}&format=pdf`;
    document.getElementById("export-xlsx").href = `/api/reports?${qs}&format=xlsx`;
    document.getElementById("export-csv").href = `/api/reports?${qs}&format=csv`;

    const out = document.getElementById("report-output");
    out.innerHTML = `<div class="card" style="padding:32px;text-align:center;font-size:14px;color:var(--muted-fg);">Computing financial report...</div>`;
    try {
      const { report } = await apiGet(`/api/reports?${qs}`);
      const summaryHtml = Object.entries(report.summary || {})
        .map(([k, v]) => `<span>${escapeHtml(k)}: ${escapeHtml(v)}</span>`)
        .join("");

      out.innerHTML = `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${escapeHtml(report.title)}</h3>
            <div style="display:flex;flex-wrap:wrap;gap:16px;font-size:12px;font-weight:500;color:var(--primary);">${summaryHtml}</div>
          </div>
          <div class="card-content-flush">
            ${
              report.rows.length === 0
                ? `<p style="padding:24px;font-size:14px;color:var(--muted-fg);">No matching records for the selected filters.</p>`
                : `<div class="table-wrapper table-wrapper-flush"><table class="data-table">
                    <thead><tr>${report.columns
                      .map((c) => `<th>${escapeHtml(c)}</th>`)
                      .join("")}</tr></thead>
                    <tbody>
                      ${report.rows
                        .map(
                          (row) =>
                            `<tr>${row
                              .map(
                                (cell) =>
                                  `<td class="tabular-nums">${escapeHtml(cell)}</td>`
                              )
                              .join("")}</tr>`
                        )
                        .join("")}
                    </tbody>
                  </table></div>`
            }
          </div>
        </div>
      `;
    } catch {
      out.innerHTML = `<div class="alert alert-error">Failed to load report.</div>`;
    }
  }

  ["rep-type", "rep-prop", "rep-from", "rep-to"].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", refreshReport);
  });

  await refreshReport();
  initIcons();
}

renderReportsPage();
