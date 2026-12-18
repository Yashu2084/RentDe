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
        <a href="/dashboard" style="font-size:12px;font-weight:500;color:#737373;">Clear search</a>
      </div>
      <div class="card-content kpi-grid-4" style="font-size:12px;">
        <div>
          <p style="font-weight:600;">Properties (${searchResults.properties.length})</p>
          <ul class="stack-sm" style="margin-top:4px;gap:4px;">
            ${searchResults.properties
              .map(
                (p) =>
                  `<li><a href="/properties/${p.id}" style="color:#176B52;">${escapeHtml(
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
                  `<li><a href="/properties/${u.property.id}/units" style="color:#176B52;">${escapeHtml(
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
                  `<li><a href="/tenants/${t.id}" style="color:#176B52;">${escapeHtml(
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
                  `<li><a href="/payments/${pay.id}" style="color:#176B52;">${escapeHtml(
                    pay.receiptNumber
                  )} · ${escapeHtml(pay.tenant.fullName)}</a></li>`
              )
              .join("")}
            ${searchResults.documents
              .map(
                (doc) =>
                  `<li><a href="/documents" style="color:#4778A8;">${escapeHtml(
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

        <button type="submit" class="btn btn-outline btn-md" style="background:#F7F8F7;">
          Apply Filters
        </button>
      </form>

      <div class="kpi-grid-4">
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:#737373;">Expected Rent (${escapeHtml(rangeLabel)})</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;">${formatINR(kpis.monthlyExpectedRent)}</p>
          <p style="margin-top:4px;font-size:12px;color:#737373;">Collection Rate: ${kpis.collectionRate}%</p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:#737373;">Rent Collected</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;color:#176B52;">${formatINR(kpis.rentCollected)}</p>
          <p style="margin-top:4px;font-size:12px;color:#737373;">Completed ledger payments</p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:#737373;">Pending Rent</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;color:#9C6514;">${formatINR(kpis.pendingRent)}</p>
          <p style="margin-top:4px;font-size:12px;color:#737373;">Total open invoice balances</p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:#737373;">Overdue Rent</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;color:#B83A3A;">${formatINR(kpis.overdueRent)}</p>
          <p style="margin-top:4px;font-size:12px;color:#737373;">Past due date</p>
        </div></div>
      </div>

      <div class="kpi-grid-8">
        <div class="card"><div class="card-content" style="padding:14px;"><p style="font-size:11px;color:#737373;">Properties</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:600;">${kpis.totalProperties}</p></div></div>
        <div class="card"><div class="card-content" style="padding:14px;"><p style="font-size:11px;color:#737373;">Total Units</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:600;">${kpis.totalUnits}</p></div></div>
        <div class="card"><div class="card-content" style="padding:14px;"><p style="font-size:11px;color:#737373;">Occupied</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:600;color:#176B52;">${kpis.occupiedUnits}</p></div></div>
        <div class="card"><div class="card-content" style="padding:14px;"><p style="font-size:11px;color:#737373;">Vacant</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:600;">${kpis.vacantUnits}</p></div></div>
        <div class="card"><div class="card-content" style="padding:14px;"><p style="font-size:11px;color:#737373;">Occupancy</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:600;">${kpis.occupancyRate}%</p></div></div>
        <div class="card"><div class="card-content" style="padding:14px;"><p style="font-size:11px;color:#737373;">Active Tenants</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:600;">${kpis.activeTenants}</p></div></div>
        <div class="card"><div class="card-content" style="padding:14px;"><p style="font-size:11px;color:#737373;">Upcoming</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:600;color:#4778A8;">${kpis.upcomingTenants}</p></div></div>
        <div class="card"><div class="card-content" style="padding:14px;"><p style="font-size:11px;color:#737373;">Leaving</p><p class="tabular-nums" style="margin-top:4px;font-size:18px;font-weight:600;color:#9C6514;">${kpis.tenantsLeaving}</p></div></div>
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
              <i data-lucide="alert-circle" style="width:16px;height:16px;color:#B83A3A;"></i>
              Overdue &amp; Due Today
            </h3>
            <a href="/rent?status=OVERDUE" style="font-size:12px;font-weight:500;color:#176B52;">View all</a>
          </div>
          <div class="card-content stack-sm">
            ${
              sections.overdueInvoices.length === 0 &&
              sections.dueTodayInvoices.length === 0
                ? `<p style="font-size:14px;color:#737373;">All due invoices are settled. No overdue balances.</p>`
                : [
                    ...sections.overdueInvoices.map(
                      (inv) => `
                        <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #EAEAEA;padding-bottom:10px;font-size:12px;">
                          <div>
                            <a href="/rent/invoices/${inv.id}" style="font-weight:600;">${escapeHtml(
                              inv.tenant.fullName
                            )}</a>
                            <p style="color:#737373;">${escapeHtml(
                              inv.property.name
                            )} · Unit ${escapeHtml(
                              inv.unit.unitNumber
                            )} · Due ${formatDateIN(inv.dueDate)}</p>
                          </div>
                          <div style="text-align:right;">
                            <span class="tabular-nums" style="font-weight:600;color:#B83A3A;">${formatINR(
                              inv.outstandingAmount
                            )}</span>
                            <div style="margin-top:2px;">${renderBadge("OVERDUE", "danger")}</div>
                          </div>
                        </div>`
                    ),
                    ...sections.dueTodayInvoices.map(
                      (inv) => `
                        <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #EAEAEA;padding-bottom:10px;font-size:12px;">
                          <div>
                            <a href="/rent/invoices/${inv.id}" style="font-weight:600;">${escapeHtml(
                              inv.tenant.fullName
                            )}</a>
                            <p style="color:#737373;">${escapeHtml(
                              inv.property.name
                            )} · Unit ${escapeHtml(inv.unit.unitNumber)} · Due Today</p>
                          </div>
                          <span class="tabular-nums" style="font-weight:600;color:#9C6514;">${formatINR(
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
            <a href="/payments" style="font-size:12px;font-weight:500;color:#176B52;">View ledger</a>
          </div>
          <div class="card-content stack-sm">
            ${
              sections.recentPayments.length === 0
                ? `<p style="font-size:14px;color:#737373;">No payments recorded yet.</p>`
                : sections.recentPayments
                    .map(
                      (pay) => `
                      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #EAEAEA;padding-bottom:10px;font-size:12px;">
                        <div>
                          <a href="/payments/${pay.id}" style="font-weight:600;color:#176B52;">${escapeHtml(
                            pay.tenant.fullName
                          )}</a>
                          <p style="color:#737373;">${escapeHtml(
                            pay.property.name
                          )} · Unit ${escapeHtml(pay.unit.unitNumber)} · ${formatDateIN(
                            pay.paymentDate
                          )} (${escapeHtml(pay.paymentMethod)})</p>
                        </div>
                        <span class="tabular-nums" style="font-weight:600;color:#176B52;">${formatINR(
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
              <i data-lucide="calendar-clock" style="width:16px;height:16px;color:#4778A8;"></i>
              Move-Ins, Move-Outs &amp; Agreements
            </h3>
          </div>
          <div class="card-content stack-md" style="font-size:12px;">
            <div>
              <p style="font-weight:600;">Upcoming Move-Ins (${sections.upcomingMoveIns.length})</p>
              ${
                sections.upcomingMoveIns.length === 0
                  ? `<p style="margin-top:4px;color:#737373;">None scheduled.</p>`
                  : `<ul class="stack-sm" style="margin-top:6px;gap:4px;">${sections.upcomingMoveIns
                      .map(
                        (t) =>
                          `<li style="display:flex;justify-content:space-between;"><a href="/tenancies/${t.id}" style="color:#176B52;">${escapeHtml(
                            t.tenant.fullName
                          )} (${escapeHtml(t.property.name)} · ${escapeHtml(
                            t.unit.unitNumber
                          )})</a><span style="color:#737373;">${formatDateIN(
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
                  ? `<p style="margin-top:4px;color:#737373;">None in notice period.</p>`
                  : `<ul class="stack-sm" style="margin-top:6px;gap:4px;">${sections.upcomingMoveOuts
                      .map(
                        (t) =>
                          `<li style="display:flex;justify-content:space-between;"><a href="/tenancies/${t.id}" style="color:#9C6514;">${escapeHtml(
                            t.tenant.fullName
                          )} (${escapeHtml(t.property.name)} · ${escapeHtml(
                            t.unit.unitNumber
                          )})</a><span style="color:#737373;">${formatDateIN(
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
                  ? `<p style="margin-top:4px;color:#737373;">No agreements expiring within 60 days.</p>`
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
                  ? `<p style="margin-top:4px;color:#737373;">100% occupied.</p>`
                  : `<ul class="stack-sm" style="margin-top:6px;gap:4px;">${sections.vacantUnitsList
                      .map(
                        (u) =>
                          `<li style="display:flex;justify-content:space-between;"><a href="/properties/${u.property.id}/units" style="color:#176B52;display:inline-flex;align-items:center;gap:4px;">${escapeHtml(
                            u.property.name
                          )} · Unit ${escapeHtml(u.unitNumber)}<i data-lucide="arrow-right" style="width:12px;height:12px;"></i></a><span class="tabular-nums" style="color:#737373;">${formatINR(
                            u.defaultRent
                          )}/mo</span></li>`
                      )
                      .join("")}</ul>`
              }
            </div>
            <div style="border-top:1px solid #EAEAEA;padding-top:12px;">
              <p style="font-weight:600;">Recent Activity</p>
              ${
                sections.recentActivity.length === 0
                  ? `<p style="margin-top:4px;color:#737373;">No workspace activity yet.</p>`
                  : `<ul class="stack-sm" style="margin-top:6px;gap:6px;">${sections.recentActivity
                      .map(
                        (log) =>
                          `<li style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;"><span>${escapeHtml(
                            log.summary
                          )}</span><span style="flex-shrink:0;color:#737373;">${formatDateTimeIN(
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
        { key: "expected", name: "Expected", color: "#4778A8" },
        { key: "collected", name: "Collected", color: "#176B52" },
      ]
    );
    if (charts.propertyIncome.length > 0) {
      renderGroupedBarChart(
        document.getElementById("chart-property"),
        charts.propertyIncome,
        [{ key: "collected", name: "Collected Rent", color: "#176B52" }]
      );
    } else {
      renderGroupedBarChart(
        document.getElementById("chart-property"),
        charts.monthlySeries,
        [{ key: "collected", name: "Collected Rent", color: "#176B52" }]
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
