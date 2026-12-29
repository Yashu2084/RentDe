import { apiGet, apiPost, ApiError } from "./api.js";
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

function getPaymentIdFromLocation() {
  const qid = getQueryParam("id");
  if (qid) return qid;
  const parts = window.location.pathname.split("/").filter(Boolean);
  if (parts[0] === "payments" && parts[1] && parts[1] !== "new") {
    return parts[1];
  }
  return null;
}

async function renderPaymentsList() {
  await initAppShell({ activePath: "/payments" });
  const { payments } = await apiGet("/api/payments");
  const mount = document.getElementById("app-content-mount");

  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Payments</h1>
          <p class="page-header-desc">Immutable payment ledger, invoice allocations, and downloadable PDF receipts.</p>
        </div>
        <div class="page-header-actions">
          <a href="/payments/new" class="btn btn-primary btn-md">
            <i data-lucide="plus" style="width:16px;height:16px;"></i>Record Payment
          </a>
        </div>
      </div>

      ${
        payments.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="wallet" style="width:20px;height:20px;"></i></div>
              <h3 class="empty-state-title">No payments recorded yet</h3>
              <p class="empty-state-desc">Record cash, UPI, NEFT, IMPS, or cheque rent payments and download PDF receipts.</p>
              <div class="empty-state-action"><a href="/payments/new" class="btn btn-primary btn-md"><i data-lucide="plus" style="width:16px;height:16px;"></i>Record Payment</a></div>
            </div>`
          : `<div class="table-wrapper"><table class="data-table">
              <thead><tr><th>Receipt #</th><th>Date</th><th>Tenant</th><th>Property · Unit</th><th>Method</th><th>Status</th><th class="text-right">Amount</th><th class="text-right">Receipt</th></tr></thead>
              <tbody>
                ${payments
                  .map(
                    (p) => `<tr>
                      <td><a href="/payments/${p.id}" style="font-weight:500;color:var(--primary);">${escapeHtml(
                        p.receiptNumber
                      )}</a></td>
                      <td style="color:var(--muted-fg);">${formatDateIN(p.paymentDate)}</td>
                      <td><a href="/tenants/${p.tenant.id}">${escapeHtml(
                        p.tenant.fullName
                      )}</a></td>
                      <td style="color:var(--muted-fg);">${escapeHtml(
                        p.property.name
                      )} · ${escapeHtml(p.unit.unitNumber)}</td>
                      <td>${escapeHtml(p.paymentMethod.replaceAll("_", " "))}</td>
                      <td>${renderStatusBadge(p.status)}</td>
                      <td class="text-right tabular-nums" style="font-weight:600;">${formatINR(
                        p.amountReceived
                      )}</td>
                      <td class="text-right">
                        <a href="/api/payments/${p.id}/receipt" style="display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:500;color:var(--secondary);">
                          <i data-lucide="download" style="width:14px;height:14px;"></i>PDF
                        </a>
                      </td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table></div>`
      }
    </div>
  `;
  initIcons();
}

async function renderNewPayment() {
  await initAppShell({ activePath: "/payments" });
  const paramTenancyId = getQueryParam("tenancyId");
  const paramTenantId = getQueryParam("tenantId");

  const [tenRes, invRes] = await Promise.all([
    apiGet("/api/tenancies"),
    apiGet("/api/rent/invoices"),
  ]);

  const openByTenancy = new Map();
  for (const inv of invRes.invoices || []) {
    if (
      ["UNPAID", "PARTIALLY_PAID", "OVERDUE"].includes(inv.status) &&
      Number(inv.outstandingAmount) > 0
    ) {
      if (!openByTenancy.has(inv.tenancyId)) openByTenancy.set(inv.tenancyId, []);
      openByTenancy.get(inv.tenancyId).push(inv);
    }
  }

  const tenancies = (tenRes.tenancies || [])
    .filter((t) =>
      ["ACTIVE", "NOTICE_GIVEN", "VACATING", "UPCOMING"].includes(t.status)
    )
    .map((t) => ({
      id: t.id,
      tenantId: t.tenantId,
      tenantName: t.tenant.fullName,
      propertyName: t.property.name,
      unitNumber: t.unit.unitNumber,
      monthlyRent: Number(t.monthlyRent),
      openInvoices: (openByTenancy.get(t.id) || []).sort(
        (a, b) => new Date(a.periodStart) - new Date(b.periodStart)
      ),
    }));

  const defaultTenancyId =
    paramTenancyId ||
    (paramTenantId
      ? tenancies.find((t) => t.tenantId === paramTenantId)?.id
      : undefined) ||
    tenancies[0]?.id ||
    "";

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <a href="/payments" class="back-link"><i data-lucide="arrow-left" style="width:14px;height:14px;"></i>Back to Payments</a>
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Record Rent Payment</h1>
          <p class="page-header-desc">Log full, partial, or advance rent payments with automatic invoice allocation.</p>
        </div>
      </div>

      <form id="record-payment-form" class="stack-lg" style="max-width:48rem;">
        <div id="payment-error" class="alert alert-error hidden"></div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Payment Details</h3></div>
          <div class="card-content stack-md">
            <div>
              <label for="tenancyId" class="form-label">Tenant &amp; Unit *</label>
              <select id="tenancyId" required class="form-select">
                <option value="">Select tenancy...</option>
                ${tenancies
                  .map(
                    (t) =>
                      `<option value="${t.id}" ${
                        t.id === defaultTenancyId ? "selected" : ""
                      }>${escapeHtml(t.tenantName)} — ${escapeHtml(
                        t.propertyName
                      )} Unit ${escapeHtml(t.unitNumber)}</option>`
                  )
                  .join("")}
              </select>
            </div>

            <div id="open-invoices-box"></div>

            <div class="form-grid-3">
              <div><label for="amountReceived" class="form-label">Amount Received (₹) *</label><input id="amountReceived" type="number" step="0.01" min="1" required class="form-input" /></div>
              <div><label for="paymentDate" class="form-label">Payment Date *</label><input id="paymentDate" type="date" required value="${todayISODate()}" class="form-input" /></div>
              <div>
                <label for="paymentMethod" class="form-label">Payment Method *</label>
                <select id="paymentMethod" class="form-select">
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="NEFT">NEFT</option>
                  <option value="IMPS">IMPS</option>
                  <option value="CASH">Cash</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            <div><label for="transactionReference" class="form-label">Transaction Reference / UTR / Cheque No</label><input id="transactionReference" placeholder="UPI/UTR 43291029381" class="form-input" /></div>
            <div><label for="notes" class="form-label">Notes</label><textarea id="notes" placeholder="Optional payment remarks..." class="form-textarea"></textarea></div>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:12px;">
          <a href="/payments" class="btn btn-outline btn-md">Cancel</a>
          <button type="submit" id="save-pay-btn" class="btn btn-primary btn-md" ${
            !defaultTenancyId ? "disabled" : ""
          }>Record Payment &amp; Generate Receipt</button>
        </div>
      </form>
    </div>
  `;

  const tenSel = document.getElementById("tenancyId");
  const amtInput = document.getElementById("amountReceived");
  const openBox = document.getElementById("open-invoices-box");
  const saveBtn = document.getElementById("save-pay-btn");

  function onTenancySelected() {
    const t = tenancies.find((x) => x.id === tenSel.value);
    saveBtn.disabled = !tenSel.value;
    if (!t) {
      openBox.innerHTML = "";
      return;
    }
    const suggested =
      Number(t.openInvoices[0]?.outstandingAmount) || t.monthlyRent || 0;
    amtInput.value = suggested > 0 ? String(suggested) : "";

    if (t.openInvoices.length > 0) {
      openBox.innerHTML = `
        <div style="border-radius:6px;border:1px solid var(--border);background:var(--surface-muted);padding:12px;font-size:12px;">
          <p style="font-weight:600;">Open Invoices (auto-allocated oldest first):</p>
          <ul class="stack-sm" style="margin-top:6px;gap:4px;color:var(--muted-fg);">
            ${t.openInvoices
              .map(
                (inv) =>
                  `<li style="display:flex;justify-content:space-between;"><span>${escapeHtml(
                    inv.invoiceNumber
                  )} (${escapeHtml(
                    inv.billingPeriodKey
                  )})</span><span class="tabular-nums" style="font-weight:500;color:var(--foreground);">${formatINR(
                    inv.outstandingAmount
                  )}</span></li>`
              )
              .join("")}
          </ul>
        </div>`;
    } else {
      openBox.innerHTML = `<p style="font-size:12px;color:var(--muted-fg);">No open invoices for this tenancy — payment will be stored as advance credit and auto-applied to future rent invoices.</p>`;
    }
  }

  tenSel.addEventListener("change", onTenancySelected);
  onTenancySelected();

  document
    .getElementById("record-payment-form")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("payment-error");
      errEl.classList.add("hidden");
      saveBtn.disabled = true;
      saveBtn.textContent = "Recording...";
      try {
        const res = await apiPost("/api/payments", {
          tenancyId: tenSel.value,
          amountReceived: Number(amtInput.value),
          paymentDate: document.getElementById("paymentDate").value,
          paymentMethod: document.getElementById("paymentMethod").value,
          transactionReference:
            document.getElementById("transactionReference").value || null,
          notes: document.getElementById("notes").value || null,
        });
        window.location.href = `/payments/${res.payment.id}`;
      } catch (err) {
        errEl.textContent =
          err instanceof ApiError ? err.message : "Failed to record payment";
        errEl.classList.remove("hidden");
        saveBtn.disabled = false;
        saveBtn.textContent = "Record Payment & Generate Receipt";
      }
    });

  initIcons();
}

async function renderPaymentDetail() {
  await initAppShell({ activePath: "/payments" });
  const id = getPaymentIdFromLocation();
  if (!id) {
    window.location.href = "/payments";
    return;
  }

  let detail;
  try {
    detail = await apiGet(`/api/payments/${id}`);
  } catch {
    document.getElementById("app-content-mount").innerHTML =
      `<div class="alert alert-error">Payment not found or access denied.</div>`;
    return;
  }

  const { payment, remainingOutstanding } = detail;
  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <a href="/payments" class="back-link"><i data-lucide="arrow-left" style="width:14px;height:14px;"></i>Back to Payments</a>
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Receipt ${escapeHtml(payment.receiptNumber)}</h1>
          <p class="page-header-desc">${escapeHtml(
            payment.tenant.fullName
          )} · ${escapeHtml(payment.property.name)} Unit ${escapeHtml(
            payment.unit.unitNumber
          )}</p>
        </div>
        <div class="page-header-actions">
          <a href="/api/payments/${payment.id}/receipt" class="btn btn-primary btn-md">
            <i data-lucide="download" style="width:16px;height:16px;"></i>Download PDF Receipt
          </a>
        </div>
      </div>

      <div class="kpi-grid-4">
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;color:var(--muted-fg);">Amount Received</p><p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;color:var(--primary);">${formatINR(
          payment.amountReceived
        )}</p></div></div>
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;color:var(--muted-fg);">Payment Date &amp; Method</p><p style="margin-top:4px;font-size:14px;font-weight:600;">${formatDateIN(
          payment.paymentDate
        )}</p><p style="margin-top:2px;font-size:12px;color:var(--muted-fg);">${escapeHtml(
          payment.paymentMethod.replaceAll("_", " ")
        )}${
          payment.transactionReference
            ? ` · ${escapeHtml(payment.transactionReference)}`
            : ""
        }</p></div></div>
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;color:var(--muted-fg);">Status</p><div style="margin-top:8px;">${renderStatusBadge(
          payment.status
        )}</div>${
          payment.reversalReason
            ? `<p style="margin-top:4px;font-size:12px;color:var(--danger);">${escapeHtml(
                payment.reversalReason
              )}</p>`
            : ""
        }</div></div>
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;color:var(--muted-fg);">Remaining Outstanding</p><p class="tabular-nums" style="margin-top:4px;font-size:20px;font-weight:600;">${formatINR(
          remainingOutstanding
        )}</p></div></div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Invoice Allocations</h3></div>
        <div class="card-content">
          ${
            payment.allocations.length === 0
              ? `<p style="font-size:14px;color:var(--muted-fg);">Stored as Advance Credit (${formatINR(
                  payment.advanceAmount
                )}).</p>`
              : `<div class="stack-sm" style="font-size:14px;">
                  ${payment.allocations
                    .map(
                      (a) => `
                    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:8px;">
                      <div>
                        <a href="/rent/invoices/${a.invoice.id}" style="font-weight:500;color:var(--primary);">${escapeHtml(
                          a.invoice.invoiceNumber
                        )}</a>
                        <span style="margin-left:8px;font-size:12px;color:var(--muted-fg);">Period ${escapeHtml(
                          a.invoice.billingPeriodKey
                        )}${a.isReversed ? " · REVERSED" : ""}</span>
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
        payment.status === "COMPLETED"
          ? `<div id="reverse-wrap">
              <button type="button" id="open-reverse-btn" class="btn btn-outline btn-md">Reverse Payment</button>
              <form id="reverse-form" class="hidden stack-sm" style="border-radius:8px;border:1px solid #F3CFCF;background:rgba(252,238,238,0.5);padding:16px;">
                <label class="form-label">Reversal Reason (Audited)</label>
                <div id="rev-pay-err" class="alert alert-error hidden"></div>
                <input id="rev-pay-reason" required placeholder="e.g., Cheque dishonoured / Duplicate entry" class="form-input" />
                <div style="display:flex;gap:8px;">
                  <button type="submit" id="confirm-rev-btn" class="btn btn-danger btn-sm">Confirm Reversal</button>
                  <button type="button" id="cancel-rev-btn" class="btn btn-outline btn-sm">Cancel</button>
                </div>
              </form>
            </div>`
          : ""
      }
    </div>
  `;

  const openBtn = document.getElementById("open-reverse-btn");
  const revForm = document.getElementById("reverse-form");
  openBtn?.addEventListener("click", () => {
    openBtn.classList.add("hidden");
    revForm.classList.remove("hidden");
  });
  document.getElementById("cancel-rev-btn")?.addEventListener("click", () => {
    revForm.classList.add("hidden");
    openBtn.classList.remove("hidden");
  });
  revForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("rev-pay-err");
    const btn = document.getElementById("confirm-rev-btn");
    errEl.classList.add("hidden");
    btn.disabled = true;
    btn.textContent = "Reversing...";
    try {
      await apiPost(`/api/payments/${payment.id}`, {
        reason: document.getElementById("rev-pay-reason").value,
      });
      await renderPaymentDetail();
    } catch (err) {
      errEl.textContent =
        err instanceof ApiError ? err.message : "Failed to reverse payment";
      errEl.classList.remove("hidden");
      btn.disabled = false;
      btn.textContent = "Confirm Reversal";
    }
  });

  initIcons();
}

const pageType = document.body.getAttribute("data-page");
if (pageType === "payments-list") renderPaymentsList();
else if (pageType === "payment-new") renderNewPayment();
else if (pageType === "payment-detail") renderPaymentDetail();
