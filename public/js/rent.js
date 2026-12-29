import { apiGet, apiPatch, apiPost, ApiError } from "./api.js";
import { initAppShell } from "./navigation.js";
import {
  escapeHtml,
  formatDateIN,
  formatINR,
  getQueryParam,
  initIcons,
  renderStatusBadge,
  todayISODate,
} from "./format.js";

function getInvoiceIdFromLocation() {
  const qid = getQueryParam("id");
  if (qid) return qid;
  const parts = window.location.pathname.split("/").filter(Boolean);
  if (parts[0] === "rent" && parts[1] === "invoices" && parts[2]) {
    return parts[2];
  }
  return null;
}

async function renderRentList() {
  await initAppShell({ activePath: "/rent" });
  const status = getQueryParam("status") || "ALL";
  const qs = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
  const { invoices } = await apiGet(`/api/rent/invoices${qs}`);

  const now = new Date();
  const defYear = now.getFullYear();
  const defMonth = now.getMonth() + 1;
  const monthOptions = Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    const label = new Date(2026, idx, 1).toLocaleString("en-IN", { month: "long" });
    return `<option value="${m}" ${m === defMonth ? "selected" : ""}>${label}</option>`;
  }).join("");

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Rent &amp; Invoices</h1>
          <p class="page-header-desc">Generate monthly rent invoices and track paid, partial, and overdue balances.</p>
        </div>
        <div class="page-header-actions">
          <a href="/payments/new" class="btn btn-primary btn-md">
            <i data-lucide="plus" style="width:16px;height:16px;"></i>Record Payment
          </a>
        </div>
      </div>

      <div class="card" style="padding:16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
          <span style="font-size:12px;font-weight:500;color:var(--muted-fg);">Generate Monthly Invoices:</span>
          <select id="gen-month" class="form-select" style="height:32px;width:auto;font-size:12px;">${monthOptions}</select>
          <input id="gen-year" type="number" value="${defYear}" class="form-input" style="height:32px;width:5rem;font-size:12px;" />
          <button type="button" id="gen-invoices-btn" class="btn btn-primary btn-sm">
            <i data-lucide="refresh-cw" style="width:14px;height:14px;"></i>Generate Invoices
          </button>
        </div>
        <span id="gen-feedback" style="font-size:12px;font-weight:500;"></span>
      </div>

      <form id="rent-filter-form" class="filter-bar">
        <select id="rent-status" class="form-select" style="width:auto;min-width:160px;">
          <option value="ALL" ${status === "ALL" ? "selected" : ""}>All Statuses</option>
          <option value="UNPAID" ${status === "UNPAID" ? "selected" : ""}>Unpaid</option>
          <option value="PARTIALLY_PAID" ${status === "PARTIALLY_PAID" ? "selected" : ""}>Partially Paid</option>
          <option value="OVERDUE" ${status === "OVERDUE" ? "selected" : ""}>Overdue</option>
          <option value="PAID" ${status === "PAID" ? "selected" : ""}>Paid</option>
          <option value="WAIVED" ${status === "WAIVED" ? "selected" : ""}>Waived</option>
          <option value="CANCELLED" ${status === "CANCELLED" ? "selected" : ""}>Cancelled</option>
        </select>
        <button type="submit" class="btn btn-outline btn-md" style="background:var(--surface-muted);">Filter</button>
      </form>

      ${
        invoices.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="receipt-indian-rupee" style="width:20px;height:20px;"></i></div>
              <h3 class="empty-state-title">No rent invoices yet</h3>
              <p class="empty-state-desc">Click Generate Invoices above to create invoices for all active tenancies.</p>
            </div>`
          : `<div class="table-wrapper"><table class="data-table">
              <thead><tr><th>Invoice #</th><th>Period</th><th>Tenant</th><th>Property · Unit</th><th>Due Date</th><th>Status</th><th class="text-right">Total</th><th class="text-right">Paid</th><th class="text-right">Outstanding</th></tr></thead>
              <tbody>
                ${invoices
                  .map(
                    (inv) => `<tr>
                      <td><a href="/rent/invoices/${inv.id}" style="font-weight:500;color:var(--primary);">${escapeHtml(
                        inv.invoiceNumber
                      )}</a></td>
                      <td class="font-mono" style="font-size:12px;color:var(--muted-fg);">${escapeHtml(
                        inv.billingPeriodKey
                      )}</td>
                      <td><a href="/tenants/${inv.tenant.id}">${escapeHtml(
                        inv.tenant.fullName
                      )}</a></td>
                      <td style="color:var(--muted-fg);">${escapeHtml(
                        inv.property.name
                      )} · ${escapeHtml(inv.unit.unitNumber)}</td>
                      <td style="color:var(--muted-fg);">${formatDateIN(inv.dueDate)}</td>
                      <td>${renderStatusBadge(inv.status)}</td>
                      <td class="text-right tabular-nums">${formatINR(inv.totalAmount)}</td>
                      <td class="text-right tabular-nums" style="color:#1F7A4D;">${formatINR(
                        inv.paidAmount
                      )}</td>
                      <td class="text-right tabular-nums" style="font-weight:600;">${formatINR(
                        inv.outstandingAmount
                      )}</td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table></div>`
      }
    </div>
  `;

  document
    .getElementById("rent-filter-form")
    ?.addEventListener("submit", (e) => {
      e.preventDefault();
      const st = document.getElementById("rent-status").value;
      window.location.href = `/rent${st && st !== "ALL" ? `?status=${st}` : ""}`;
    });

  document
    .getElementById("gen-invoices-btn")
    ?.addEventListener("click", async () => {
      const btn = document.getElementById("gen-invoices-btn");
      const fb = document.getElementById("gen-feedback");
      btn.disabled = true;
      fb.textContent = "";
      try {
        const res = await apiPost("/api/rent/invoices", {
          year: Number(document.getElementById("gen-year").value),
          month: Number(document.getElementById("gen-month").value),
        });
        fb.style.color = "#1F7A4D";
        fb.textContent = `Generated ${res.createdCount} invoice(s); skipped ${res.skippedCount} already billed.`;
        setTimeout(() => renderRentList(), 600);
      } catch (err) {
        fb.style.color = "var(--danger)";
        fb.textContent =
          err instanceof ApiError ? err.message : "Failed to generate invoices";
      } finally {
        btn.disabled = false;
      }
    });

  initIcons();
}

async function renderInvoiceDetail() {
  await initAppShell({ activePath: "/rent" });
  const id = getInvoiceIdFromLocation();
  if (!id) {
    window.location.href = "/rent";
    return;
  }

  let res;
  try {
    res = await apiGet(`/api/rent/invoices/${id}`);
  } catch {
    document.getElementById("app-content-mount").innerHTML =
      `<div class="alert alert-error">Invoice not found or access denied.</div>`;
    return;
  }

  const inv = res.invoice;
  const outstanding = Number(inv.outstandingAmount || 0);
  const paid = Number(inv.paidAmount || 0);
  const canAdjust = !["PAID", "CANCELLED", "WAIVED"].includes(inv.status);

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <a href="/rent" class="back-link"><i data-lucide="arrow-left" style="width:14px;height:14px;"></i>Back to Rent &amp; Invoices</a>
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Invoice ${escapeHtml(inv.invoiceNumber)}</h1>
          <p class="page-header-desc">${escapeHtml(inv.tenant.fullName)} · ${escapeHtml(
            inv.property.name
          )} Unit ${escapeHtml(inv.unit.unitNumber)} · Period ${escapeHtml(
            inv.billingPeriodKey
          )}</p>
        </div>
        <div class="page-header-actions">
          ${
            outstanding > 0
              ? `<a href="/payments/new?tenancyId=${inv.tenancyId}" class="btn btn-primary btn-md">
                  <i data-lucide="plus" style="width:16px;height:16px;"></i>Record Payment
                </a>`
              : ""
          }
        </div>
      </div>

      <div class="kpi-grid-4">
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;color:var(--muted-fg);">Status</p><div style="margin-top:8px;">${renderStatusBadge(
          inv.status
        )}</div><p style="margin-top:8px;font-size:12px;color:var(--muted-fg);">Due: ${formatDateIN(
          inv.dueDate
        )}</p></div></div>
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;color:var(--muted-fg);">Total Invoice</p><p class="tabular-nums" style="margin-top:4px;font-size:20px;font-weight:600;">${formatINR(
          inv.totalAmount
        )}</p><p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">Base ${formatINR(
          inv.baseRent
        )} + Charges ${formatINR(inv.additionalCharges)}</p></div></div>
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;color:var(--muted-fg);">Amount Paid</p><p class="tabular-nums" style="margin-top:4px;font-size:20px;font-weight:600;color:#1F7A4D;">${formatINR(
          inv.paidAmount
        )}</p></div></div>
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;color:var(--muted-fg);">Outstanding Balance</p><p class="tabular-nums" style="margin-top:4px;font-size:20px;font-weight:600;color:var(--danger);">${formatINR(
          inv.outstandingAmount
        )}</p></div></div>
      </div>

      ${
        inv.prorationNote
          ? `<div class="alert alert-info">${escapeHtml(inv.prorationNote)}</div>`
          : ""
      }

      <div class="card">
        <div class="card-header"><h3 class="card-title">Payment Allocations</h3></div>
        <div class="card-content">
          ${
            inv.allocations.length === 0
              ? `<p style="font-size:14px;color:var(--muted-fg);">No payment allocations applied to this invoice yet.</p>`
              : `<div class="stack-sm" style="font-size:14px;">
                  ${inv.allocations
                    .map(
                      (a) => `
                    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:8px;">
                      <div>
                        <a href="/payments/${a.payment.id}" style="font-weight:500;color:var(--primary);">${escapeHtml(
                          a.payment.receiptNumber
                        )}</a>
                        <span style="margin-left:8px;font-size:12px;color:var(--muted-fg);">${formatDateIN(
                          a.payment.paymentDate
                        )} · ${escapeHtml(a.payment.paymentMethod)}${
                          a.isReversed ? " (REVERSED)" : ""
                        }</span>
                      </div>
                      <span class="tabular-nums" style="font-weight:500;">${formatINR(
                        a.amount
                      )}</span>
                    </div>`
                    )
                    .join("")}
                </div>`
          }
        </div>
      </div>

      ${
        canAdjust
          ? `<div class="card"><div class="card-content stack-sm">
              <h3 style="font-size:14px;font-weight:600;">Invoice Adjustments</h3>
              <div id="inv-adj-err" class="alert alert-error hidden"></div>
              <div>
                <label class="form-label">Reason / Note</label>
                <input id="inv-adj-reason" placeholder="e.g., Owner goodwill waiver or billing correction" class="form-input" />
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button type="button" id="btn-waive-inv" class="btn btn-outline btn-md">Waive Remaining Balance</button>
                ${
                  paid === 0
                    ? `<button type="button" id="btn-cancel-inv" class="btn btn-danger btn-md">Cancel Invoice</button>`
                    : ""
                }
              </div>
            </div></div>`
          : ""
      }
    </div>
  `;

  async function runAction(action) {
    const reason = document.getElementById("inv-adj-reason").value.trim();
    const errEl = document.getElementById("inv-adj-err");
    if (!reason) {
      errEl.textContent = "Please enter a reason for this action.";
      errEl.classList.remove("hidden");
      return;
    }
    errEl.classList.add("hidden");
    try {
      await apiPatch(`/api/rent/invoices/${inv.id}`, { action, reason });
      await renderInvoiceDetail();
    } catch (err) {
      errEl.textContent = err instanceof ApiError ? err.message : "Action failed";
      errEl.classList.remove("hidden");
    }
  }

  document
    .getElementById("btn-waive-inv")
    ?.addEventListener("click", () => runAction("WAIVE"));
  document
    .getElementById("btn-cancel-inv")
    ?.addEventListener("click", () => runAction("CANCEL"));
  initIcons();
}

async function renderRentRevisions() {
  await initAppShell({ activePath: "/rent-revisions" });
  const filterTenancyId = getQueryParam("tenancyId") || "";

  const [revRes, tenRes] = await Promise.all([
    apiGet(
      `/api/rent-revisions${
        filterTenancyId
          ? `?tenancyId=${encodeURIComponent(filterTenancyId)}`
          : ""
      }`
    ),
    apiGet("/api/tenancies"),
  ]);

  const revisions = revRes.revisions || [];
  const activeTenancies = (tenRes.tenancies || []).filter((t) =>
    ["ACTIVE", "NOTICE_GIVEN", "UPCOMING"].includes(t.status)
  );
  const today = todayISODate();

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Rent Revisions</h1>
          <p class="page-header-desc">Increase or decrease rent immediately or schedule future-dated revisions without altering historical invoices.</p>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Schedule or Apply Rent Revision</h3></div>
        <div class="card-content">
          <div id="rev-error" class="alert alert-error hidden" style="margin-bottom:16px;"></div>
          <div id="rev-success" class="alert alert-success hidden" style="margin-bottom:16px;"></div>

          <form id="rent-revision-form" class="stack-md">
            <div class="form-grid-2">
              <div>
                <label class="form-label">Tenancy *</label>
                <select id="rev-tenancy" required class="form-select">
                  <option value="">Select tenancy...</option>
                  ${activeTenancies
                    .map(
                      (t) =>
                        `<option value="${t.id}" ${
                          t.id === (filterTenancyId || activeTenancies[0]?.id)
                            ? "selected"
                            : ""
                        }>${escapeHtml(t.tenant.fullName)} — ${escapeHtml(
                          t.property.name
                        )} Unit ${escapeHtml(t.unit.unitNumber)} (${formatINR(
                          t.monthlyRent
                        )})</option>`
                    )
                    .join("")}
                </select>
              </div>
              <div>
                <label class="form-label">Effective Date *</label>
                <input id="rev-date" type="date" required value="${today}" class="form-input" />
              </div>
            </div>

            <div class="form-grid-4">
              <div>
                <label class="form-label">Direction</label>
                <select id="rev-type" class="form-select">
                  <option value="INCREASE">Rent Increase</option>
                  <option value="DECREASE">Rent Decrease</option>
                </select>
              </div>
              <div>
                <label class="form-label">Calculation Mode</label>
                <select id="rev-mode" class="form-select">
                  <option value="FIXED">Fixed Amount (₹)</option>
                  <option value="PERCENTAGE">Percentage (%)</option>
                </select>
              </div>
              <div>
                <label class="form-label" id="rev-val-label">Amount (₹)</label>
                <input id="rev-val" type="number" step="0.01" min="0.01" required value="1500" class="form-input" />
              </div>
              <div>
                <label class="form-label">Mid-Cycle Proration</label>
                <select id="rev-proration" class="form-select">
                  <option value="NEXT_FULL_CYCLE">Next Full Cycle</option>
                  <option value="PRORATE_MID_CYCLE">Prorate Mid-Cycle</option>
                </select>
              </div>
            </div>

            <div>
              <label class="form-label">Reason</label>
              <input id="rev-reason" value="Annual rent escalation" placeholder="Annual lease renewal / Market adjustment" class="form-input" />
            </div>

            <div id="rev-live-preview" class="stack-sm" style="border-radius:6px;border:1px solid var(--border);background:var(--surface-muted);padding:12px;font-size:12px;"></div>

            <div style="display:flex;justify-content:flex-end;">
              <button type="submit" id="rev-submit-btn" class="btn btn-primary btn-md">Save Rent Revision</button>
            </div>
          </form>
        </div>
      </div>

      ${
        revisions.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="trending-up" style="width:20px;height:20px;"></i></div>
              <h3 class="empty-state-title">No rent revisions recorded</h3>
              <p class="empty-state-desc">Schedule an annual escalation or rent adjustment above.</p>
            </div>`
          : `<div class="table-wrapper"><table class="data-table">
              <thead><tr><th>Tenant</th><th>Property · Unit</th><th>Type</th><th>Effective Date</th><th class="text-right">Previous</th><th class="text-right">Revised</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${revisions
                  .map(
                    (r) => `<tr>
                      <td style="font-weight:500;">${escapeHtml(r.tenancy.tenant.fullName)}</td>
                      <td style="color:var(--muted-fg);">${escapeHtml(
                        r.tenancy.property.name
                      )} · ${escapeHtml(r.tenancy.unit.unitNumber)}</td>
                      <td>${escapeHtml(r.revisionType)} (${escapeHtml(r.changeMode)})</td>
                      <td style="color:var(--muted-fg);">${formatDateIN(r.effectiveDate)}</td>
                      <td class="text-right tabular-nums">${formatINR(r.previousRent)}</td>
                      <td class="text-right tabular-nums" style="font-weight:600;color:var(--primary);">${formatINR(
                        r.revisedRent
                      )}</td>
                      <td>${renderStatusBadge(r.status)}</td>
                      <td>${
                        r.status === "SCHEDULED"
                          ? `<button type="button" class="btn btn-outline btn-sm js-cancel-rev" data-rev-id="${r.id}">Cancel</button>`
                          : `<span style="font-size:12px;color:var(--muted-fg);">—</span>`
                      }</td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table></div>`
      }
    </div>
  `;

  function updatePreview() {
    const tid = document.getElementById("rev-tenancy").value;
    const sel = activeTenancies.find((t) => t.id === tid);
    const previewEl = document.getElementById("rev-live-preview");
    const mode = document.getElementById("rev-mode").value;
    document.getElementById("rev-val-label").textContent =
      mode === "PERCENTAGE" ? "Percentage (%)" : "Amount (₹)";

    if (!sel) {
      previewEl.classList.add("hidden");
      return;
    }
    previewEl.classList.remove("hidden");
    const currentRent = Number(sel.monthlyRent);
    const val = Number(document.getElementById("rev-val").value || 0);
    const type = document.getElementById("rev-type").value;
    const eff = document.getElementById("rev-date").value;
    const reason = document.getElementById("rev-reason").value;
    const delta = mode === "PERCENTAGE" ? (currentRent * val) / 100 : val;
    const revised =
      type === "INCREASE" ? currentRent + delta : Math.max(0, currentRent - delta);

    const msg = `Hello ${sel.tenant.fullName}, please note that the monthly rent for ${sel.property.name}, Unit ${sel.unit.unitNumber}, will be revised from ${formatINR(
      currentRent
    )} to ${formatINR(revised)} effective ${eff}.${reason ? ` Reason: ${reason}.` : ""}`;

    previewEl.innerHTML = `
      <div style="font-weight:500;">Current: ${formatINR(currentRent)} → New: <span style="color:var(--primary);">${formatINR(
        revised
      )}</span></div>
      <p style="color:var(--muted-fg);"><strong>Notification preview:</strong> ${escapeHtml(msg)}</p>
    `;
  }

  ["rev-tenancy", "rev-date", "rev-type", "rev-mode", "rev-val", "rev-reason"].forEach(
    (id) => {
      document.getElementById(id)?.addEventListener("input", updatePreview);
      document.getElementById(id)?.addEventListener("change", updatePreview);
    }
  );
  updatePreview();

  document
    .getElementById("rent-revision-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("rev-error");
      const okEl = document.getElementById("rev-success");
      const btn = document.getElementById("rev-submit-btn");
      errEl.classList.add("hidden");
      okEl.classList.add("hidden");
      btn.disabled = true;
      btn.textContent = "Saving...";
      try {
        const res = await apiPost("/api/rent-revisions", {
          tenancyId: document.getElementById("rev-tenancy").value,
          revisionType: document.getElementById("rev-type").value,
          changeMode: document.getElementById("rev-mode").value,
          changeValue: Number(document.getElementById("rev-val").value),
          effectiveDate: document.getElementById("rev-date").value,
          prorationPolicy: document.getElementById("rev-proration").value,
          reason: document.getElementById("rev-reason").value || null,
        });
        okEl.textContent = `Revision saved. Tenant preview: ${res.previewMessage}`;
        okEl.classList.remove("hidden");
        setTimeout(() => renderRentRevisions(), 800);
      } catch (err) {
        errEl.textContent =
          err instanceof ApiError ? err.message : "Failed to save rent revision";
        errEl.classList.remove("hidden");
      } finally {
        btn.disabled = false;
        btn.textContent = "Save Rent Revision";
      }
    });

  document.querySelectorAll(".js-cancel-rev").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const revisionId = btn.getAttribute("data-rev-id");
      await apiPatch("/api/rent-revisions", { revisionId });
      await renderRentRevisions();
    });
  });

  initIcons();
}

const pageType = document.body.getAttribute("data-page");
if (pageType === "rent-list") renderRentList();
else if (pageType === "invoice-detail") renderInvoiceDetail();
else if (pageType === "rent-revisions") renderRentRevisions();
