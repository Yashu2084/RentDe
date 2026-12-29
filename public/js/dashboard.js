import { apiGet } from "./api.js";
import { initAppShell } from "./navigation.js";
import { renderGroupedBarChart } from "./charts.js";
import {
  escapeHtml,
  formatDateIN,
  formatDateTimeIN,
  formatINR,
  getQueryParam,
  initIcons,
  renderBadge,
  renderStatusBadge,
} from "./format.js";

function renderSearchBanner(q, searchResults) {
  if (!q || !searchResults) return "";
  return `
    <div class="card" style="border-color:rgba(23,107,82,0.3);">
      <div class="card-header">
        <h3 class="card-title">Search results for &ldquo;${escapeHtml(q)}&rdquo;</h3>
        <a href="/dashboard" style="font-size:12px;font-weight:500;color:var(--muted-fg);">Clear search</a>
      </div>
      <div class="card-content kpi-grid-4" style="font-size:12px;">
        <div>
          <p style="font-weight:600;">Properties (${searchResults.properties.length})</p>
          <ul class="stack-sm" style="margin-top:4px;gap:4px;">
            ${searchResults.properties
              .map(
                (p) =>
                  `<li><a href="/properties/${p.id}" style="color:var(--primary);">${escapeHtml(
                    p.name
                  )} (${escapeHtml(p.city)})</a></li>`
              )
              .join("")}
          </ul>
        </div>
        <div>
          <p style="font-weight:600;">Units (${searchResults.units.length})</p>
          <ul class="stack-sm" style="margin-top:4px;gap:4px;">
            ${searchResults.units
              .map(
                (u) =>
                  `<li><a href="/properties/${u.property.id}/units" style="color:var(--primary);">${escapeHtml(
                    u.property.name
                  )} · Unit ${escapeHtml(u.unitNumber)}</a></li>`
              )
              .join("")}
          </ul>
        </div>
        <div>
          <p style="font-weight:600;">Tenants (${searchResults.tenants.length})</p>
          <ul class="stack-sm" style="margin-top:4px;gap:4px;">
            ${searchResults.tenants
              .map(
                (t) =>
                  `<li><a href="/tenants/${t.id}" style="color:var(--primary);">${escapeHtml(
                    t.fullName
                  )} (${escapeHtml(t.mobileNumber)})</a></li>`
              )
              .join("")}
          </ul>
        </div>
        <div>
          <p style="font-weight:600;">Payments &amp; Docs (${
            searchResults.payments.length + searchResults.documents.length
          })</p>
          <ul class="stack-sm" style="margin-top:4px;gap:4px;">
            ${searchResults.payments
              .map(
                (pay) =>
                  `<li><a href="/payments/${pay.id}" style="color:var(--primary);">${escapeHtml(
                    pay.receiptNumber
                  )} · ${escapeHtml(pay.tenant.fullName)}</a></li>`
              )
              .join("")}
            ${searchResults.documents
              .map(
                (doc) =>
                  `<li><a href="/documents" style="color:var(--secondary);">${escapeHtml(
                    doc.name
                  )}</a></li>`
              )
              .join("")}
          </ul>
        </div>
      </div>
    </div>
  `;
}

async function loadDashboard() {
  const auth = await initAppShell({ activePath: "/dashboard" });
  const range = getQueryParam("range") || "current_month";
  const propertyId = getQueryParam("propertyId") || "ALL";
  const from = getQueryParam("from") || "";
  const to = getQueryParam("to") || "";
  const q = getQueryParam("q") || "";

  const params = new URLSearchParams({ range });
  if (propertyId && propertyId !== "ALL") params.set("propertyId", propertyId);
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const [data, searchResults] = await Promise.all([
    apiGet(`/api/dashboard?${params.toString()}`),
    q ? apiGet(`/api/search?q=${encodeURIComponent(q)}`) : Promise.resolve(null),
  ]);

  const { kpis, charts, sections, propertiesList, rangeLabel } = data;
  const mount = document.getElementById("app-content-mount");
  if (!mount) return;

  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Owner Dashboard</h1>
          <p class="page-header-desc">${escapeHtml(auth.organization.name)} · ${escapeHtml(
    rangeLabel
  )}</p>
        </div>
        <div class="page-header-actions">
          <a href="/properties/new" class="btn btn-outline btn-md">
            <i data-lucide="plus" style="width:16px;height:16px;"></i>
            Add Property
          </a>
          <a href="/payments/new" class="btn btn-primary btn-md">
            <i data-lucide="plus" style="width:16px;height:16px;"></i>
            Record Payment
          </a>
        </div>
      </div>

      ${renderSearchBanner(q, searchResults)}

      <form id="dashboard-filter-form" class="filter-bar">
        <select name="range" id="filter-range" class="form-select" style="width:auto;min-width:160px;">
          <option value="current_month" ${range === "current_month" ? "selected" : ""}>Current Month</option>
          <option value="previous_month" ${range === "previous_month" ? "selected" : ""}>Previous Month</option>
          <option value="last_3_months" ${range === "last_3_months" ? "selected" : ""}>Last 3 Months</option>
          <option value="last_6_months" ${range === "last_6_months" ? "selected" : ""}>Last 6 Months</option>
          <option value="last_12_months" ${range === "last_12_months" ? "selected" : ""}>Last 12 Months</option>
        </select>

        <select name="propertyId" id="filter-property" class="form-select" style="width:auto;min-width:180px;">
          <option value="ALL">All Properties</option>
          ${propertiesList
            .map(
              (p) =>
                `<option value="${p.id}" ${
                  propertyId === p.id ? "selected" : ""
                }>${escapeHtml(p.name)}</option>`
            )
            .join("")}
        </select>

        <button type="submit" class="btn btn-outline btn-md" style="background:var(--surface-muted);">
          Apply Filters
        </button>
      </form>

      <div class="kpi-strip">
        <div class="kpi-strip-cell">
          <p style="font-size:12px;font-weight:600;color:var(--muted-fg);">Expected Rent (${escapeHtml(rangeLabel)})</p>
          <p class="tabular-nums" style="margin-top:6px;font-size:24px;font-weight:700;color:var(--foreground);">${formatINR(kpis.monthlyExpectedRent)}</p>
          <p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">Collection Rate: ${kpis.collectionRate}%</p>
        </div>
        <div class="kpi-strip-cell">
          <p style="font-size:12px;font-weight:600;color:var(--muted-fg);">Rent Collected</p>
          <p class="tabular-nums" style="margin-top:6px;font-size:24px;font-weight:700;color:var(--primary);">${formatINR(kpis.rentCollected)}</p>
          <p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">Completed ledger payments</p>
        </div>
        <div class="kpi-strip-cell">
          <p style="font-size:12px;font-weight:600;color:var(--muted-fg);">Pending Rent</p>
          <p class="tabular-nums" style="margin-top:6px;font-size:24px;font-weight:700;color:var(--warning);">${formatINR(kpis.pendingRent)}</p>
          <p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">Total open invoice balances</p>
        </div>
        <div class="kpi-strip-cell">
          <p style="font-size:12px;font-weight:600;color:var(--muted-fg);">Overdue Rent</p>
          <p class="tabular-nums" style="margin-top:6px;font-size:24px;font-weight:700;color:var(--danger);">${formatINR(kpis.overdueRent)}</p>
          <p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">Past due date</p>
        </div>
      </div>

      <div class="portfolio-stone-band">
        <div><p style="font-size:11px;font-weight:600;color:var(--muted-fg);">Properties</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:700;">${kpis.totalProperties}</p></div>
        <div><p style="font-size:11px;font-weight:600;color:var(--muted-fg);">Total Units</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:700;">${kpis.totalUnits}</p></div>
        <div><p style="font-size:11px;font-weight:600;color:var(--muted-fg);">Occupied</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:700;color:var(--primary);">${kpis.occupiedUnits}</p></div>
        <div><p style="font-size:11px;font-weight:600;color:var(--muted-fg);">Vacant</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:700;">${kpis.vacantUnits}</p></div>
        <div><p style="font-size:11px;font-weight:600;color:var(--muted-fg);">Occupancy</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:700;">${kpis.occupancyRate}%</p></div>
        <div><p style="font-size:11px;font-weight:600;color:var(--muted-fg);">Active Tenants</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:700;">${kpis.activeTenants}</p></div>
        <div><p style="font-size:11px;font-weight:600;color:var(--muted-fg);">Upcoming</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:700;color:var(--secondary);">${kpis.upcomingTenants}</p></div>
        <div><p style="font-size:11px;font-weight:600;color:var(--muted-fg);">Leaving</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:700;color:var(--warning);">${kpis.tenantsLeaving}</p></div>
      </div>

      <div class="grid-2col">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Expected vs Collected Rent (6 Months)</h3></div>
          <div class="card-content"><div id="chart-monthly" class="chart-box"></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Monthly Collection Trend &amp; Property Income</h3></div>
          <div class="card-content"><div id="chart-property" class="chart-box"></div></div>
        </div>
      </div>

      <div class="grid-2col">
        <!-- Overdue & Due Today -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">
              <i data-lucide="alert-circle" style="width:16px;height:16px;color:var(--danger);"></i>
              Overdue &amp; Due Today
            </h3>
            <a href="/rent?status=OVERDUE" style="font-size:12px;font-weight:500;color:var(--primary);">View all</a>
          </div>
          <div class="card-content stack-sm">
            ${
              sections.overdueInvoices.length === 0 &&
              sections.dueTodayInvoices.length === 0
                ? `<p style="font-size:14px;color:var(--muted-fg);">All due invoices are settled. No overdue balances.</p>`
                : [
                    ...sections.overdueInvoices.map(
                      (inv) => `
                        <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:10px;font-size:12px;">
                          <div>
                            <a href="/rent/invoices/${inv.id}" style="font-weight:600;">${escapeHtml(
                              inv.tenant.fullName
                            )}</a>
                            <p style="color:var(--muted-fg);">${escapeHtml(
                              inv.property.name
                            )} · Unit ${escapeHtml(
                              inv.unit.unitNumber
                            )} · Due ${formatDateIN(inv.dueDate)}</p>
                          </div>
                          <div style="text-align:right;">
                            <span class="tabular-nums" style="font-weight:600;color:var(--danger);">${formatINR(
                              inv.outstandingAmount
                            )}</span>
                            <div style="margin-top:2px;">${renderBadge("OVERDUE", "danger")}</div>
                          </div>
                        </div>`
                    ),
                    ...sections.dueTodayInvoices.map(
                      (inv) => `
                        <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:10px;font-size:12px;">
                          <div>
                            <a href="/rent/invoices/${inv.id}" style="font-weight:600;">${escapeHtml(
                              inv.tenant.fullName
                            )}</a>
                            <p style="color:var(--muted-fg);">${escapeHtml(
                              inv.property.name
                            )} · Unit ${escapeHtml(inv.unit.unitNumber)} · Due Today</p>
                          </div>
                          <span class="tabular-nums" style="font-weight:600;color:var(--warning);">${formatINR(
                            inv.outstandingAmount
                          )}</span>
                        </div>`
                    ),
                  ].join("")
            }
          </div>
        </div>

        <!-- Recent Payments -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Recent Payments</h3>
            <a href="/payments" style="font-size:12px;font-weight:500;color:var(--primary);">View ledger</a>
          </div>
          <div class="card-content stack-sm">
            ${
              sections.recentPayments.length === 0
                ? `<p style="font-size:14px;color:var(--muted-fg);">No payments recorded yet.</p>`
                : sections.recentPayments
                    .map(
                      (pay) => `
                      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:10px;font-size:12px;">
                        <div>
                          <a href="/payments/${pay.id}" style="font-weight:600;color:var(--primary);">${escapeHtml(
                            pay.tenant.fullName
                          )}</a>
                          <p style="color:var(--muted-fg);">${escapeHtml(
                            pay.property.name
                          )} · Unit ${escapeHtml(pay.unit.unitNumber)} · ${formatDateIN(
                            pay.paymentDate
                          )} (${escapeHtml(pay.paymentMethod)})</p>
                        </div>
                        <span class="tabular-nums" style="font-weight:600;color:var(--primary);">${formatINR(
                          pay.amountReceived
                        )}</span>
                      </div>`
                    )
                    .join("")
            }
          </div>
        </div>

        <!-- Move-Ins, Move-Outs & Agreements -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">
              <i data-lucide="calendar-clock" style="width:16px;height:16px;color:var(--secondary);"></i>
              Move-Ins, Move-Outs &amp; Agreements
            </h3>
          </div>
          <div class="card-content stack-md" style="font-size:12px;">
            <div>
              <p style="font-weight:600;">Upcoming Move-Ins (${sections.upcomingMoveIns.length})</p>
              ${
                sections.upcomingMoveIns.length === 0
                  ? `<p style="margin-top:4px;color:var(--muted-fg);">None scheduled.</p>`
                  : `<ul class="stack-sm" style="margin-top:6px;gap:4px;">${sections.upcomingMoveIns
                      .map(
                        (t) =>
                          `<li style="display:flex;justify-content:space-between;"><a href="/tenancies/${t.id}" style="color:var(--primary);">${escapeHtml(
                            t.tenant.fullName
                          )} (${escapeHtml(t.property.name)} · ${escapeHtml(
                            t.unit.unitNumber
                          )})</a><span style="color:var(--muted-fg);">${formatDateIN(
                            t.moveInDate
                          )}</span></li>`
                      )
                      .join("")}</ul>`
              }
            </div>
            <div>
              <p style="font-weight:600;">Upcoming Move-Outs (${sections.upcomingMoveOuts.length})</p>
              ${
                sections.upcomingMoveOuts.length === 0
                  ? `<p style="margin-top:4px;color:var(--muted-fg);">None in notice period.</p>`
                  : `<ul class="stack-sm" style="margin-top:6px;gap:4px;">${sections.upcomingMoveOuts
                      .map(
                        (t) =>
                          `<li style="display:flex;justify-content:space-between;"><a href="/tenancies/${t.id}" style="color:var(--warning);">${escapeHtml(
                            t.tenant.fullName
                          )} (${escapeHtml(t.property.name)} · ${escapeHtml(
                            t.unit.unitNumber
                          )})</a><span style="color:var(--muted-fg);">${formatDateIN(
                            t.expectedMoveOutDate
                          )}</span></li>`
                      )
                      .join("")}</ul>`
              }
            </div>
            <div>
              <p style="font-weight:600;">Agreements Expiring (60d) (${sections.expiringAgreements.length})</p>
              ${
                sections.expiringAgreements.length === 0
                  ? `<p style="margin-top:4px;color:var(--muted-fg);">No agreements expiring within 60 days.</p>`
                  : `<ul class="stack-sm" style="margin-top:6px;gap:4px;">${sections.expiringAgreements
                      .map(
                        (a) =>
                          `<li style="display:flex;justify-content:space-between;align-items:center;"><span>${escapeHtml(
                            a.tenant.fullName
                          )} · ${escapeHtml(a.property.name)} ${escapeHtml(
                            a.unit.unitNumber
                          )}</span>${renderStatusBadge(formatDateIN(a.endDate))}</li>`
                      )
                      .join("")}</ul>`
              }
            </div>
          </div>
        </div>

        <!-- Vacant Units & Recent Activity -->
        <div class="card">
          <div class="card-header"><h3 class="card-title">Vacant Units &amp; Recent Activity</h3></div>
          <div class="card-content stack-md" style="font-size:12px;">
            <div>
              <p style="font-weight:600;">Vacant Units (${sections.vacantUnitsList.length})</p>
              ${
                sections.vacantUnitsList.length === 0
                  ? `<p style="margin-top:4px;color:var(--muted-fg);">100% occupied.</p>`
                  : `<ul class="stack-sm" style="margin-top:6px;gap:4px;">${sections.vacantUnitsList
                      .map(
                        (u) =>
                          `<li style="display:flex;justify-content:space-between;"><a href="/properties/${u.property.id}/units" style="color:var(--primary);display:inline-flex;align-items:center;gap:4px;">${escapeHtml(
                            u.property.name
                          )} · Unit ${escapeHtml(u.unitNumber)}<i data-lucide="arrow-right" style="width:12px;height:12px;"></i></a><span class="tabular-nums" style="color:var(--muted-fg);">${formatINR(
                            u.defaultRent
                          )}/mo</span></li>`
                      )
                      .join("")}</ul>`
              }
            </div>
            <div style="border-top:1px solid var(--border);padding-top:12px;">
              <p style="font-weight:600;">Recent Activity</p>
              ${
                sections.recentActivity.length === 0
                  ? `<p style="margin-top:4px;color:var(--muted-fg);">No workspace activity yet.</p>`
                  : `<ul class="stack-sm" style="margin-top:6px;gap:6px;">${sections.recentActivity
                      .map(
                        (log) =>
                          `<li style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;"><span>${escapeHtml(
                            log.summary
                          )}</span><span style="flex-shrink:0;color:var(--muted-fg);">${formatDateTimeIN(
                            log.createdAt
                          )}</span></li>`
                      )
                      .join("")}</ul>`
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  document
    .getElementById("dashboard-filter-form")
    ?.addEventListener("submit", (e) => {
      e.preventDefault();
      const nextRange = document.getElementById("filter-range").value;
      const nextProp = document.getElementById("filter-property").value;
      const nextUrl = new URLSearchParams({ range: nextRange });
      if (nextProp && nextProp !== "ALL") nextUrl.set("propertyId", nextProp);
      window.location.href = `/dashboard?${nextUrl.toString()}`;
    });

  const renderAllCharts = () => {
    renderGroupedBarChart(
      document.getElementById("chart-monthly"),
      charts.monthlySeries,
      [
        { key: "expected", name: "Expected", color: "#A7B8A2" },
        { key: "collected", name: "Collected", color: "#244B3B" },
      ]
    );
    if (charts.propertyIncome.length > 0) {
      renderGroupedBarChart(
        document.getElementById("chart-property"),
        charts.propertyIncome,
        [{ key: "collected", name: "Collected Rent", color: "#244B3B" }]
      );
    } else {
      renderGroupedBarChart(
        document.getElementById("chart-property"),
        charts.monthlySeries,
        [{ key: "collected", name: "Collected Rent", color: "#244B3B" }]
      );
    }
  };

  renderAllCharts();
  window.addEventListener("resize", renderAllCharts);
  initIcons();
}

loadDashboard().catch((err) => {
  console.error(err);
});
