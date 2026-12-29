import { apiGet, apiPatch, apiPost, ApiError } from "./api.js";
import { initAppShell } from "./navigation.js";
import {
  escapeHtml,
  formatDateIN,
  formatDateTimeIN,
  formatINR,
  getQueryParam,
  initIcons,
  renderStatusBadge,
  todayISODate,
} from "./format.js";

function getEntityIdFromLocation(segment) {
  const qid = getQueryParam("id");
  if (qid) return qid;
  const parts = window.location.pathname.split("/").filter(Boolean);
  if (parts[0] === segment && parts[1] && parts[1] !== "new") {
    return parts[1];
  }
  return null;
}

async function renderTenantsList() {
  await initAppShell({ activePath: "/tenants" });
  const search = getQueryParam("search") || "";
  const status = getQueryParam("status") || "ALL";
  const qs = new URLSearchParams();
  if (search) qs.set("search", search);
  if (status && status !== "ALL") qs.set("status", status);

  const { tenants } = await apiGet(`/api/tenants?${qs.toString()}`);
  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Tenants</h1>
          <p class="page-header-desc">Manage tenant profiles, active units, balances, and rental history.</p>
        </div>
        <div class="page-header-actions">
          <a href="/tenants/new" class="btn btn-primary btn-md">
            <i data-lucide="plus" style="width:16px;height:16px;"></i>Register Tenant
          </a>
        </div>
      </div>

      <form id="tenants-filter-form" class="filter-bar">
        <input type="search" id="tenant-search" value="${escapeHtml(search)}" placeholder="Search tenant name, mobile, or email..." class="form-input" style="flex:1;" />
        <select id="tenant-status" class="form-select" style="width:auto;min-width:160px;">
          <option value="ALL" ${status === "ALL" ? "selected" : ""}>All Statuses</option>
          <option value="ACTIVE" ${status === "ACTIVE" ? "selected" : ""}>Active</option>
          <option value="UPCOMING" ${status === "UPCOMING" ? "selected" : ""}>Upcoming</option>
          <option value="NOTICE_GIVEN" ${status === "NOTICE_GIVEN" ? "selected" : ""}>Notice Given</option>
          <option value="VACATING" ${status === "VACATING" ? "selected" : ""}>Vacating</option>
          <option value="VACATED" ${status === "VACATED" ? "selected" : ""}>Vacated</option>
        </select>
        <button type="submit" class="btn btn-outline btn-md" style="background:var(--surface-muted);">Filter</button>
      </form>

      ${
        tenants.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="users" style="width:20px;height:20px;"></i></div>
              <h3 class="empty-state-title">No tenants found</h3>
              <p class="empty-state-desc">Register your first tenant and assign them to a rental unit.</p>
              <div class="empty-state-action"><a href="/tenants/new" class="btn btn-primary btn-md"><i data-lucide="plus" style="width:16px;height:16px;"></i>Register Tenant</a></div>
            </div>`
          : `<div class="table-wrapper"><table class="data-table">
              <thead><tr><th>Tenant</th><th>Mobile</th><th>Property &amp; Unit</th><th>Status</th><th class="text-right">Monthly Rent</th><th class="text-right">Outstanding</th></tr></thead>
              <tbody>
                ${tenants
                  .map(
                    (t) => `<tr>
                      <td>
                        <a href="/tenants/${t.id}" style="font-weight:500;color:var(--primary);">${escapeHtml(
                          t.fullName
                        )}</a>
                        ${t.email ? `<p style="font-size:12px;color:var(--muted-fg);">${escapeHtml(t.email)}</p>` : ""}
                      </td>
                      <td style="color:var(--muted-fg);">${escapeHtml(t.mobileNumber)}</td>
                      <td>${
                        t.activeTenancy
                          ? `<a href="/tenancies/${t.activeTenancy.id}">${escapeHtml(
                              t.activeTenancy.property.name
                            )} · Unit ${escapeHtml(t.activeTenancy.unit.unitNumber)}</a>`
                          : `<span style="font-size:12px;color:var(--muted-fg);">Unassigned</span>`
                      }</td>
                      <td>${renderStatusBadge(t.status)}</td>
                      <td class="text-right tabular-nums" style="font-weight:500;">${
                        t.activeTenancy ? formatINR(t.activeTenancy.monthlyRent) : "—"
                      }</td>
                      <td class="text-right tabular-nums" style="font-weight:500;color:${
                        t.outstandingBalance > 0 ? "var(--danger)" : "var(--foreground)"
                      };">${formatINR(t.outstandingBalance)}</td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table></div>`
      }
    </div>
  `;

  document
    .getElementById("tenants-filter-form")
    ?.addEventListener("submit", (e) => {
      e.preventDefault();
      const s = document.getElementById("tenant-search").value.trim();
      const st = document.getElementById("tenant-status").value;
      const p = new URLSearchParams();
      if (s) p.set("search", s);
      if (st && st !== "ALL") p.set("status", st);
      window.location.href = `/tenants${p.toString() ? `?${p.toString()}` : ""}`;
    });
  initIcons();
}

async function renderNewTenant() {
  await initAppShell({ activePath: "/tenants" });
  const defaultPropertyId = getQueryParam("propertyId") || "";
  const { properties } = await apiGet("/api/properties");

  // Load units per property
  const propertyDetails = await Promise.all(
    properties.map((p) => apiGet(`/api/properties/${p.id}/units`))
  );
  const propOptions = propertyDetails.map((d) => ({
    id: d.property.id,
    name: d.property.name,
    units: d.units,
  }));

  const initialPropId = defaultPropertyId || propOptions[0]?.id || "";
  const today = todayISODate();

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <a href="/tenants" class="back-link"><i data-lucide="arrow-left" style="width:14px;height:14px;"></i>Back to Tenants</a>
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Register New Tenant</h1>
          <p class="page-header-desc">Add personal details, identification, and assign a rental unit.</p>
        </div>
      </div>

      <form id="new-tenant-form" class="stack-lg" style="max-width:56rem;">
        <div id="tenant-error" class="alert alert-error hidden"></div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Personal &amp; Identification Details</h3></div>
          <div class="card-content stack-md">
            <div class="form-grid-3">
              <div><label for="fullName" class="form-label">Full Name *</label><input id="fullName" required placeholder="Rahul Verma" class="form-input" /></div>
              <div><label for="mobileNumber" class="form-label">Mobile Number *</label><input id="mobileNumber" required placeholder="+91 98765 43210" class="form-input" /></div>
              <div><label for="email" class="form-label">Email Address</label><input id="email" type="email" placeholder="rahul@example.in" class="form-input" /></div>
            </div>
            <div class="form-grid-2">
              <div>
                <label for="idType" class="form-label">ID Type</label>
                <select id="idType" class="form-select">
                  <option value="Aadhaar">Aadhaar</option>
                  <option value="PAN">PAN Card</option>
                  <option value="Passport">Passport</option>
                  <option value="Driving Licence">Driving Licence</option>
                  <option value="Voter ID">Voter ID</option>
                </select>
              </div>
              <div><label for="idReference" class="form-label">ID Reference / Masked Number</label><input id="idReference" placeholder="XXXX-XXXX-4521" class="form-input" /></div>
            </div>
            <div class="form-grid-2">
              <div><label for="emergencyName" class="form-label">Emergency Contact Name</label><input id="emergencyName" placeholder="Suresh Verma" class="form-input" /></div>
              <div><label for="emergencyPhone" class="form-label">Emergency Contact Phone</label><input id="emergencyPhone" placeholder="+91 98765 00000" class="form-input" /></div>
            </div>
            <div><label for="permanentAddress" class="form-label">Permanent Address</label><textarea id="permanentAddress" placeholder="Home address for records and agreement" class="form-textarea"></textarea></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Unit Assignment &amp; Rental Terms</h3>
            <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:500;">
              <input type="checkbox" id="assignNow" checked />
              Assign to rental unit now
            </label>
          </div>
          <div class="card-content stack-md" id="tenancy-fields-wrap">
            <div class="form-grid-2">
              <div>
                <label for="propertyId" class="form-label">Property *</label>
                <select id="propertyId" class="form-select">
                  <option value="">Select property...</option>
                  ${propOptions
                    .map(
                      (p) =>
                        `<option value="${p.id}" ${
                          p.id === initialPropId ? "selected" : ""
                        }>${escapeHtml(p.name)}</option>`
                    )
                    .join("")}
                </select>
              </div>
              <div>
                <label for="unitId" class="form-label">Available Unit *</label>
                <select id="unitId" class="form-select"></select>
              </div>
            </div>

            <div class="form-grid-4">
              <div><label for="monthlyRent" class="form-label">Monthly Rent (₹) *</label><input id="monthlyRent" type="number" min="1" required class="form-input" /></div>
              <div><label for="additionalCharges" class="form-label">Maintenance/Charges (₹)</label><input id="additionalCharges" type="number" min="0" value="0" class="form-input" /></div>
              <div><label for="securityDepositAmount" class="form-label">Security Deposit (₹)</label><input id="securityDepositAmount" type="number" min="0" value="0" class="form-input" /></div>
              <div><label for="rentDueDay" class="form-label">Due Day (1-31)</label><input id="rentDueDay" type="number" min="1" max="31" value="5" class="form-input" /></div>
            </div>

            <div class="form-grid-4">
              <div><label for="moveInDate" class="form-label">Move-in Date *</label><input id="moveInDate" type="date" required value="${today}" class="form-input" /></div>
              <div><label for="agreementStartDate" class="form-label">Agreement Start</label><input id="agreementStartDate" type="date" value="${today}" class="form-input" /></div>
              <div><label for="agreementEndDate" class="form-label">Agreement End</label><input id="agreementEndDate" type="date" class="form-input" /></div>
              <div>
                <label for="billingFrequency" class="form-label">Billing Frequency</label>
                <select id="billingFrequency" class="form-select">
                  <option value="MONTHLY">Monthly</option>
                  <option value="QUARTERLY">Quarterly</option>
                </select>
              </div>
            </div>

            <label style="display:flex;align-items:center;gap:8px;font-size:12px;">
              <input type="checkbox" id="depositCollected" checked />
              Security deposit already collected from tenant
            </label>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:12px;">
          <a href="/tenants" class="btn btn-outline btn-md">Cancel</a>
          <button type="submit" id="save-tenant-btn" class="btn btn-primary btn-md">Register Tenant</button>
        </div>
      </form>
    </div>
  `;

  const propSel = document.getElementById("propertyId");
  const unitSel = document.getElementById("unitId");
  const rentInput = document.getElementById("monthlyRent");
  const depositInput = document.getElementById("securityDepositAmount");
  const assignCheck = document.getElementById("assignNow");
  const tenancyWrap = document.getElementById("tenancy-fields-wrap");

  function refreshUnitsForProperty(pid) {
    const prop = propOptions.find((p) => p.id === pid);
    const eligible =
      prop?.units.filter(
        (u) => u.status === "VACANT" || u.allowSharedOccupancy
      ) ?? [];
    unitSel.innerHTML =
      `<option value="">Select unit...</option>` +
      eligible
        .map(
          (u) =>
            `<option value="${u.id}">Unit ${escapeHtml(u.unitNumber)} (${escapeHtml(
              u.status
            )})</option>`
        )
        .join("");
    const first = eligible[0];
    if (first) {
      unitSel.value = first.id;
      rentInput.value = first.defaultRent;
      depositInput.value = first.defaultDeposit;
    } else {
      rentInput.value = "";
      depositInput.value = "0";
    }
  }

  refreshUnitsForProperty(initialPropId);
  propSel.addEventListener("change", () => refreshUnitsForProperty(propSel.value));
  unitSel.addEventListener("change", () => {
    const prop = propOptions.find((p) => p.id === propSel.value);
    const unit = prop?.units.find((u) => u.id === unitSel.value);
    if (unit) {
      rentInput.value = unit.defaultRent;
      depositInput.value = unit.defaultDeposit;
    }
  });
  assignCheck.addEventListener("change", () => {
    const checked = assignCheck.checked;
    tenancyWrap.classList.toggle("hidden", !checked);
    rentInput.required = checked;
    document.getElementById("moveInDate").required = checked;
  });

  document
    .getElementById("new-tenant-form")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("tenant-error");
      const btn = document.getElementById("save-tenant-btn");
      errEl.classList.add("hidden");

      const payload = {
        fullName: document.getElementById("fullName").value,
        mobileNumber: document.getElementById("mobileNumber").value,
        email: document.getElementById("email").value || null,
        permanentAddress:
          document.getElementById("permanentAddress").value || null,
        emergencyName: document.getElementById("emergencyName").value || null,
        emergencyPhone: document.getElementById("emergencyPhone").value || null,
        idType: document.getElementById("idType").value || null,
        idReference: document.getElementById("idReference").value || null,
      };

      if (assignCheck.checked) {
        if (!propSel.value || !unitSel.value) {
          errEl.textContent = "Select a property and an available unit to assign.";
          errEl.classList.remove("hidden");
          return;
        }
        payload.tenancy = {
          propertyId: propSel.value,
          unitId: unitSel.value,
          monthlyRent: Number(rentInput.value),
          additionalCharges: Number(
            document.getElementById("additionalCharges").value || 0
          ),
          securityDepositAmount: Number(depositInput.value || 0),
          depositCollected: document.getElementById("depositCollected").checked,
          rentDueDay: Number(document.getElementById("rentDueDay").value || 5),
          billingFrequency: document.getElementById("billingFrequency").value,
          occupantsCount: 1,
          moveInDate: document.getElementById("moveInDate").value,
          agreementStartDate:
            document.getElementById("agreementStartDate").value || null,
          agreementEndDate:
            document.getElementById("agreementEndDate").value || null,
        };
      }

      btn.disabled = true;
      btn.textContent = "Saving...";
      try {
        const res = await apiPost("/api/tenants", payload);
        window.location.href = `/tenants/${res.tenant.id}`;
      } catch (err) {
        errEl.textContent =
          err instanceof ApiError ? err.message : "Failed to register tenant";
        errEl.classList.remove("hidden");
        btn.disabled = false;
        btn.textContent = "Register Tenant";
      }
    });
  initIcons();
}

async function renderTenantDetail() {
  await initAppShell({ activePath: "/tenants" });
  const id = getEntityIdFromLocation("tenants");
  if (!id) {
    window.location.href = "/tenants";
    return;
  }

  let profile;
  try {
    profile = await apiGet(`/api/tenants/${id}`);
  } catch {
    document.getElementById("app-content-mount").innerHTML =
      `<div class="alert alert-error">Tenant not found or access denied.</div>`;
    return;
  }

  const { tenant, outstandingBalance, activityLogs } = profile;
  const currentTenancy =
    tenant.tenancies.find((t) =>
      ["ACTIVE", "NOTICE_GIVEN", "VACATING", "UPCOMING"].includes(t.status)
    ) ?? tenant.tenancies[0];

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <a href="/tenants" class="back-link"><i data-lucide="arrow-left" style="width:14px;height:14px;"></i>Back to Tenants</a>
      <div class="page-header">
        <div>
          <h1 class="page-header-title">${escapeHtml(tenant.fullName)}</h1>
          <p class="page-header-desc">${escapeHtml(tenant.mobileNumber)}${
            tenant.email ? ` · ${escapeHtml(tenant.email)}` : ""
          }</p>
        </div>
        <div class="page-header-actions">
          <button type="button" id="toggle-edit-tenant" class="btn btn-outline btn-md">Edit Tenant</button>
          ${
            currentTenancy
              ? `<a href="/tenancies/${currentTenancy.id}" class="btn btn-outline btn-md">Manage Tenancy</a>`
              : ""
          }
          <a href="/payments/new?tenantId=${tenant.id}" class="btn btn-primary btn-md">
            <i data-lucide="plus" style="width:16px;height:16px;"></i>Record Payment
          </a>
        </div>
      </div>

      <div id="edit-tenant-card" class="card hidden">
        <div class="card-header"><h3 class="card-title">Edit Tenant Profile</h3></div>
        <div class="card-content">
          <div id="edit-tenant-err" class="alert alert-error hidden" style="margin-bottom:12px;"></div>
          <form id="edit-tenant-form" class="stack-md">
            <div class="form-grid-3">
              <div><label class="form-label">Full Name</label><input id="et-name" class="form-input" required value="${escapeHtml(tenant.fullName)}" /></div>
              <div><label class="form-label">Mobile Number</label><input id="et-mobile" class="form-input" required value="${escapeHtml(tenant.mobileNumber)}" /></div>
              <div><label class="form-label">Email</label><input id="et-email" type="email" class="form-input" value="${escapeHtml(tenant.email || "")}" /></div>
            </div>
            <div style="display:flex;gap:8px;justify-content:flex-end;">
              <button type="button" id="cancel-edit-tenant" class="btn btn-outline btn-sm">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
            </div>
          </form>
        </div>
      </div>

      <div class="kpi-grid-4">
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Tenant Status</p>
          <div style="margin-top:8px;">${renderStatusBadge(tenant.status)}</div>
          <p style="margin-top:8px;font-size:12px;color:var(--muted-fg);">${
            currentTenancy
              ? `${escapeHtml(currentTenancy.property.name)} · Unit ${escapeHtml(
                  currentTenancy.unit.unitNumber
                )}`
              : "No unit assigned"
          }</p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Monthly Rent</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;">${
            currentTenancy ? formatINR(currentTenancy.monthlyRent) : "—"
          }</p>
          <p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">Due day: ${
            currentTenancy ? `${currentTenancy.rentDueDay}th` : "—"
          }</p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Security Deposit Held</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;">${
            currentTenancy?.securityDeposit
              ? formatINR(currentTenancy.securityDeposit.heldAmount)
              : "₹0"
          }</p>
          <p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">${
            currentTenancy?.securityDeposit?.status ?? "N/A"
          }</p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Outstanding Balance</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;color:${
            outstandingBalance > 0 ? "var(--danger)" : "var(--primary)"
          };">${formatINR(outstandingBalance)}</p>
          <p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">${tenant.rentInvoices.length} total invoices</p>
        </div></div>
      </div>

      <div class="grid-2col">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Personal &amp; ID Details</h3></div>
          <div class="card-content stack-sm" style="font-size:14px;">
            <div style="display:flex;justify-content:space-between;"><span style="color:var(--muted-fg);">ID Type / Reference</span><span style="font-weight:500;">${escapeHtml(
              tenant.idType || "—"
            )} ${tenant.idReference ? `(${escapeHtml(tenant.idReference)})` : ""}</span></div>
            <div style="display:flex;justify-content:space-between;"><span style="color:var(--muted-fg);">Emergency Contact</span><span style="font-weight:500;">${escapeHtml(
              tenant.emergencyName || "—"
            )} ${tenant.emergencyPhone ? `· ${escapeHtml(tenant.emergencyPhone)}` : ""}</span></div>
            <div style="display:flex;justify-content:space-between;gap:16px;"><span style="color:var(--muted-fg);">Permanent Address</span><span style="text-align:right;">${escapeHtml(
              tenant.permanentAddress || "—"
            )}</span></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Tenancy &amp; Agreement History</h3></div>
          <div class="card-content stack-sm" style="font-size:14px;">
            ${
              tenant.tenancies.length === 0
                ? `<p style="color:var(--muted-fg);">No tenancy history recorded.</p>`
                : tenant.tenancies
                    .map(
                      (ten) => `
                    <div style="display:flex;align-items:center;justify-content:space-between;border-radius:6px;border:1px solid var(--border);padding:12px;">
                      <div>
                        <a href="/tenancies/${ten.id}" style="font-weight:500;color:var(--primary);">${escapeHtml(
                          ten.property.name
                        )} · Unit ${escapeHtml(ten.unit.unitNumber)}</a>
                        <p style="font-size:12px;color:var(--muted-fg);">Move-in: ${formatDateIN(
                          ten.moveInDate
                        )}${
                          ten.actualMoveOutDate
                            ? ` · Moved out: ${formatDateIN(ten.actualMoveOutDate)}`
                            : ""
                        }</p>
                      </div>
                      <div style="text-align:right;">
                        ${renderStatusBadge(ten.status)}
                        <p class="tabular-nums" style="margin-top:4px;font-size:12px;font-weight:500;">${formatINR(
                          ten.monthlyRent
                        )}/mo</p>
                      </div>
                    </div>`
                    )
                    .join("")
            }
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Payment History</h3></div>
        <div class="card-content-flush">
          ${
            tenant.payments.length === 0
              ? `<p style="padding:20px;font-size:14px;color:var(--muted-fg);">No payments recorded yet.</p>`
              : `<div class="table-wrapper table-wrapper-flush"><table class="data-table">
                  <thead><tr><th>Receipt #</th><th>Date</th><th>Method</th><th>Reference</th><th>Status</th><th class="text-right">Amount</th></tr></thead>
                  <tbody>
                    ${tenant.payments
                      .map(
                        (pay) => `<tr>
                          <td><a href="/payments/${pay.id}" style="font-weight:500;color:var(--primary);">${escapeHtml(
                            pay.receiptNumber
                          )}</a></td>
                          <td style="color:var(--muted-fg);">${formatDateIN(pay.paymentDate)}</td>
                          <td>${escapeHtml(pay.paymentMethod)}</td>
                          <td style="color:var(--muted-fg);">${escapeHtml(pay.transactionReference || "—")}</td>
                          <td>${renderStatusBadge(pay.status)}</td>
                          <td class="text-right tabular-nums" style="font-weight:500;">${formatINR(
                            pay.amountReceived
                          )}</td>
                        </tr>`
                      )
                      .join("")}
                  </tbody>
                </table></div>`
          }
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Activity Timeline</h3></div>
        <div class="card-content stack-sm">
          ${
            activityLogs.length === 0
              ? `<p style="font-size:14px;color:var(--muted-fg);">No activity recorded yet.</p>`
              : activityLogs
                  .map(
                    (log) => `
                  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;border-bottom:1px solid var(--border);padding-bottom:10px;font-size:12px;">
                    <span>${escapeHtml(log.summary)}</span>
                    <span style="flex-shrink:0;color:var(--muted-fg);">${formatDateTimeIN(log.createdAt)}</span>
                  </div>`
                  )
                  .join("")
          }
        </div>
      </div>
    </div>
  `;

  const editCard = document.getElementById("edit-tenant-card");
  document.getElementById("toggle-edit-tenant")?.addEventListener("click", () => {
    editCard.classList.toggle("hidden");
  });
  document.getElementById("cancel-edit-tenant")?.addEventListener("click", () => {
    editCard.classList.add("hidden");
  });
  document.getElementById("edit-tenant-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("edit-tenant-err");
    errEl.classList.add("hidden");
    try {
      await apiPatch(`/api/tenants/${tenant.id}`, {
        fullName: document.getElementById("et-name").value,
        mobileNumber: document.getElementById("et-mobile").value,
        email: document.getElementById("et-email").value || null,
      });
      await renderTenantDetail();
    } catch (err) {
      errEl.textContent = err instanceof ApiError ? err.message : "Update failed";
      errEl.classList.remove("hidden");
    }
  });
  initIcons();
}

async function renderTenanciesList() {
  await initAppShell({ activePath: "/tenancies" });
  const status = getQueryParam("status") || "ALL";
  const qs = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
  const { tenancies } = await apiGet(`/api/tenancies${qs}`);

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Tenancies</h1>
          <p class="page-header-desc">Track move-ins, notice periods, move-outs, and deposit settlements.</p>
        </div>
        <div class="page-header-actions">
          <a href="/tenants/new" class="btn btn-primary btn-md">
            <i data-lucide="plus" style="width:16px;height:16px;"></i>New Tenancy
          </a>
        </div>
      </div>

      <form id="tenancies-filter-form" class="filter-bar">
        <select id="tenancy-status" class="form-select" style="width:auto;min-width:160px;">
          <option value="ALL" ${status === "ALL" ? "selected" : ""}>All Stages</option>
          <option value="UPCOMING" ${status === "UPCOMING" ? "selected" : ""}>Upcoming</option>
          <option value="ACTIVE" ${status === "ACTIVE" ? "selected" : ""}>Active</option>
          <option value="NOTICE_GIVEN" ${status === "NOTICE_GIVEN" ? "selected" : ""}>Notice Given</option>
          <option value="VACATING" ${status === "VACATING" ? "selected" : ""}>Vacating</option>
          <option value="ENDED" ${status === "ENDED" ? "selected" : ""}>Ended</option>
        </select>
        <button type="submit" class="btn btn-outline btn-md" style="background:var(--surface-muted);">Filter</button>
      </form>

      ${
        tenancies.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="file-check-2" style="width:20px;height:20px;"></i></div>
              <h3 class="empty-state-title">No tenancies yet</h3>
              <p class="empty-state-desc">Assign a tenant to a vacant unit to start tracking rent and tenancy milestones.</p>
            </div>`
          : `<div class="table-wrapper"><table class="data-table">
              <thead><tr><th>Tenant</th><th>Property · Unit</th><th>Move-in</th><th>Stage</th><th class="text-right">Monthly Rent</th><th class="text-right">Deposit</th></tr></thead>
              <tbody>
                ${tenancies
                  .map(
                    (t) => `<tr>
                      <td><a href="/tenancies/${t.id}" style="font-weight:500;color:var(--primary);">${escapeHtml(
                        t.tenant.fullName
                      )}</a></td>
                      <td>${escapeHtml(t.property.name)} · Unit ${escapeHtml(
                        t.unit.unitNumber
                      )}</td>
                      <td style="color:var(--muted-fg);">${formatDateIN(t.moveInDate)}</td>
                      <td>${renderStatusBadge(t.status)}</td>
                      <td class="text-right tabular-nums" style="font-weight:500;">${formatINR(
                        t.monthlyRent
                      )}</td>
                      <td class="text-right tabular-nums" style="color:var(--muted-fg);">${formatINR(
                        t.securityDeposit?.heldAmount ?? t.securityDepositAmount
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
    .getElementById("tenancies-filter-form")
    ?.addEventListener("submit", (e) => {
      e.preventDefault();
      const st = document.getElementById("tenancy-status").value;
      window.location.href = `/tenancies${st && st !== "ALL" ? `?status=${st}` : ""}`;
    });
  initIcons();
}

async function renderTenancyDetail() {
  await initAppShell({ activePath: "/tenancies" });
  const id = getEntityIdFromLocation("tenancies");
  if (!id) {
    window.location.href = "/tenancies";
    return;
  }

  let res;
  try {
    res = await apiGet(`/api/tenancies/${id}`);
  } catch {
    document.getElementById("app-content-mount").innerHTML =
      `<div class="alert alert-error">Tenancy not found or access denied.</div>`;
    return;
  }

  const tenancy = res.tenancy;
  const heldDeposit = Number(
    tenancy.securityDeposit?.heldAmount ?? tenancy.securityDepositAmount ?? 0
  );
  const today = todayISODate();

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <a href="/tenancies" class="back-link"><i data-lucide="arrow-left" style="width:14px;height:14px;"></i>Back to Tenancies</a>
      <div class="page-header">
        <div>
          <h1 class="page-header-title">${escapeHtml(tenancy.tenant.fullName)} — ${escapeHtml(
            tenancy.property.name
          )} Unit ${escapeHtml(tenancy.unit.unitNumber)}</h1>
          <p class="page-header-desc">Move-in ${formatDateIN(
            tenancy.moveInDate
          )} · Due on ${tenancy.rentDueDay}th (${escapeHtml(tenancy.billingFrequency)})</p>
        </div>
        <div class="page-header-actions">${renderStatusBadge(tenancy.status)}</div>
      </div>

      <div class="kpi-grid-4">
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;color:var(--muted-fg);">Monthly Rent</p><p class="tabular-nums" style="margin-top:4px;font-size:20px;font-weight:600;">${formatINR(tenancy.monthlyRent)}</p></div></div>
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;color:var(--muted-fg);">Additional Charges</p><p class="tabular-nums" style="margin-top:4px;font-size:20px;font-weight:600;">${formatINR(tenancy.additionalCharges)}</p></div></div>
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;color:var(--muted-fg);">Security Deposit Held</p><p class="tabular-nums" style="margin-top:4px;font-size:20px;font-weight:600;">${formatINR(heldDeposit)}</p></div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;color:var(--muted-fg);">Deposit Status</p>
          <p style="margin-top:4px;font-size:14px;font-weight:600;">${escapeHtml(
            tenancy.securityDeposit?.status ?? "N/A"
          )}</p>
          ${
            tenancy.securityDeposit?.settledDate
              ? `<p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">Refunded: ${formatINR(
                  tenancy.securityDeposit.refundedAmount
                )} · Deducted: ${formatINR(tenancy.securityDeposit.deductedAmount)}</p>`
              : ""
          }
        </div></div>
      </div>

      ${
        tenancy.status !== "ENDED"
          ? `<div class="card">
              <div class="card-header"><h3 class="card-title">Tenancy Lifecycle Actions</h3></div>
              <div class="card-content stack-lg">
                <div id="lifecycle-err" class="alert alert-error hidden"></div>

                ${
                  tenancy.status === "UPCOMING"
                    ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-radius:6px;border:1px solid var(--border);padding:16px;">
                        <div><p style="font-size:14px;font-weight:500;">Confirm Tenant Move-In</p><p style="font-size:12px;color:var(--muted-fg);">Marks tenancy as Active and unit as Occupied.</p></div>
                        <button type="button" id="btn-activate-movein" class="btn btn-primary btn-md">Confirm Move-In</button>
                      </div>`
                    : ""
                }

                ${
                  tenancy.status === "ACTIVE"
                    ? `<div class="stack-sm" style="border-radius:6px;border:1px solid var(--border);padding:16px;">
                        <p style="font-size:14px;font-weight:500;">Record Move-Out Notice</p>
                        <div class="form-grid-2">
                          <div><label class="form-label">Notice Given Date</label><input type="date" id="noticeDate" value="${today}" class="form-input" /></div>
                          <div><label class="form-label">Expected Move-Out Date</label><input type="date" id="expectedMoveOut" class="form-input" /></div>
                        </div>
                        <div><button type="button" id="btn-record-notice" class="btn btn-outline btn-md">Record Notice Given</button></div>
                      </div>`
                    : ""
                }

                ${
                  tenancy.status === "NOTICE_GIVEN"
                    ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-radius:6px;border:1px solid var(--border);padding:16px;">
                        <div><p style="font-size:14px;font-weight:500;">Mark as Vacating</p><p style="font-size:12px;color:var(--muted-fg);">Indicates move-out inspection and settlement are underway.</p></div>
                        <button type="button" id="btn-mark-vacating" class="btn btn-outline btn-md">Mark Vacating</button>
                      </div>`
                    : ""
                }

                <div class="stack-sm" style="border-radius:6px;border:1px solid var(--border);background:var(--surface-muted);padding:16px;">
                  <p style="font-size:14px;font-weight:600;">Complete Move-Out &amp; Settle Security Deposit (Held: ${formatINR(heldDeposit)})</p>
                  <div class="form-grid-3">
                    <div><label class="form-label">Actual Move-Out Date</label><input type="date" id="actualMoveOut" value="${today}" class="form-input" /></div>
                    <div><label class="form-label">Deposit Deductions (₹)</label><input type="number" min="0" id="deducted" value="0" class="form-input" /></div>
                    <div><label class="form-label">Deposit Refunded (₹)</label><input type="number" min="0" id="refunded" value="${heldDeposit}" class="form-input" /></div>
                  </div>
                  <div><label class="form-label">Deduction Reason (if any)</label><input id="deductionReason" placeholder="Painting / unpaid electricity / damages" class="form-input" /></div>
                  <div><label class="form-label">Final Settlement Notes</label><textarea id="settlementNotes" placeholder="Handover keys collected, final meter reading verified..." class="form-textarea"></textarea></div>
                  <div><button type="button" id="btn-complete-moveout" class="btn btn-danger btn-md">Complete Move-Out &amp; Mark Unit Vacant</button></div>
                </div>
              </div>
            </div>`
          : ""
      }

      <div class="card">
        <div class="card-header"><h3 class="card-title">Related Links</h3></div>
        <div class="card-content" style="display:flex;flex-wrap:wrap;gap:12px;font-size:14px;">
          <a href="/tenants/${tenancy.tenant.id}" class="btn btn-outline btn-sm" style="color:var(--primary);">View Tenant Profile</a>
          <a href="/properties/${tenancy.property.id}" class="btn btn-outline btn-sm" style="color:var(--primary);">View Property Dashboard</a>
          <a href="/rent-revisions?tenancyId=${tenancy.id}" class="btn btn-outline btn-sm" style="color:var(--secondary);">Schedule Rent Revision</a>
        </div>
      </div>
    </div>
  `;

  async function runLifecycle(payload) {
    const errEl = document.getElementById("lifecycle-err");
    errEl.classList.add("hidden");
    try {
      await apiPatch(`/api/tenancies/${tenancy.id}`, payload);
      await renderTenancyDetail();
    } catch (err) {
      errEl.textContent =
        err instanceof ApiError ? err.message : "Lifecycle update failed";
      errEl.classList.remove("hidden");
    }
  }

  document
    .getElementById("btn-activate-movein")
    ?.addEventListener("click", () => runLifecycle({ action: "ACTIVATE_MOVE_IN" }));

  document
    .getElementById("btn-record-notice")
    ?.addEventListener("click", () => {
      const expectedMoveOutDate = document.getElementById("expectedMoveOut").value;
      if (!expectedMoveOutDate) return;
      runLifecycle({
        action: "RECORD_NOTICE",
        noticeGivenDate: document.getElementById("noticeDate").value,
        expectedMoveOutDate,
      });
    });

  document
    .getElementById("btn-mark-vacating")
    ?.addEventListener("click", () => runLifecycle({ action: "MARK_VACATING" }));

  const deductedInput = document.getElementById("deducted");
  const refundedInput = document.getElementById("refunded");
  deductedInput?.addEventListener("input", () => {
    const val = Number(deductedInput.value || 0);
    refundedInput.value = String(Math.max(0, heldDeposit - val));
  });

  document
    .getElementById("btn-complete-moveout")
    ?.addEventListener("click", () => {
      const actualMoveOutDate = document.getElementById("actualMoveOut").value;
      if (!actualMoveOutDate) return;
      runLifecycle({
        action: "COMPLETE_MOVE_OUT",
        actualMoveOutDate,
        finalRentAdjustment: 0,
        utilityAdjustment: 0,
        depositDeductedAmount: Number(deductedInput.value || 0),
        depositRefundedAmount: Number(refundedInput.value || 0),
        deductionReason:
          document.getElementById("deductionReason").value || undefined,
        settlementNotes:
          document.getElementById("settlementNotes").value || undefined,
      });
    });

  initIcons();
}

const pageType = document.body.getAttribute("data-page");
if (pageType === "tenants-list") renderTenantsList();
else if (pageType === "tenant-new") renderNewTenant();
else if (pageType === "tenant-detail") renderTenantDetail();
else if (pageType === "tenancies-list") renderTenanciesList();
else if (pageType === "tenancy-detail") renderTenancyDetail();
