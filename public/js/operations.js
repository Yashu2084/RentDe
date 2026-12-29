import { apiGet, apiPatch, apiPost, apiUpload, ApiError } from "./api.js";
import { initAppShell } from "./navigation.js";
import {
  escapeHtml,
  formatDateIN,
  formatDateTimeIN,
  formatINR,
  initIcons,
  renderBadge,
  renderStatusBadge,
  todayISODate,
} from "./format.js";

async function renderNotificationsPage() {
  await initAppShell({ activePath: "/notifications" });
  const [notifData, tenData] = await Promise.all([
    apiGet("/api/notifications"),
    apiGet("/api/tenancies"),
  ]);

  const { notifications, templates, providers } = notifData;
  const tenantChoices = (tenData.tenancies || [])
    .filter((t) => ["ACTIVE", "NOTICE_GIVEN", "UPCOMING"].includes(t.status))
    .map((t) => ({
      id: t.tenant.id,
      fullName: t.tenant.fullName,
      mobileNumber: t.tenant.mobileNumber,
      email: t.tenant.email || null,
      propertyName: t.property.name,
      unitNumber: t.unit.unitNumber,
      monthlyRent: t.monthlyRent,
    }));

  // Fetch emails if needed via tenants list
  const { tenants: allTenants } = await apiGet("/api/tenants");
  const emailById = new Map(allTenants.map((t) => [t.id, t.email]));
  tenantChoices.forEach((tc) => {
    if (!tc.email) tc.email = emailById.get(tc.id) || null;
  });

  const firstTenant = tenantChoices[0];
  const defaultMsg = firstTenant
    ? `Hello ${firstTenant.fullName}, your monthly rent of ₹${Number(
        firstTenant.monthlyRent
      ).toLocaleString("en-IN")} for ${firstTenant.propertyName}, Unit ${
        firstTenant.unitNumber
      }, is due on the 5th. Thank you.`
    : "";

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Notifications</h1>
          <p class="page-header-desc">Preview templates, send reminders over configured channels, and review delivery logs.</p>
        </div>
        <div class="page-header-actions">
          <button type="button" id="mark-all-read-btn" class="btn btn-outline btn-sm">Mark All Read</button>
        </div>
      </div>

      <div class="card" style="padding:16px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px;">
        <span style="font-weight:600;">Configured Channels:</span>
        ${renderBadge("In-App: Active", "success")}
        ${renderBadge(
          `Email (Resend): ${providers.email ? "Configured" : "Not configured"}`,
          providers.email ? "success" : "warning"
        )}
        ${renderBadge(
          `WhatsApp API: ${providers.whatsapp ? "Configured" : "Not configured"}`,
          providers.whatsapp ? "success" : "warning"
        )}
        ${renderBadge(
          `SMS Gateway: ${providers.sms ? "Configured" : "Not configured"}`,
          providers.sms ? "success" : "warning"
        )}
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Compose &amp; Preview Tenant Notification</h3></div>
        <div class="card-content">
          <div id="notif-feedback" class="alert hidden" style="margin-bottom:16px;"></div>
          <form id="notif-send-form" class="stack-md">
            <div class="form-grid-4">
              <div>
                <label class="form-label">Tenant</label>
                <select id="notif-tenant" class="form-select">
                  <option value="">Workspace Owner (In-App)</option>
                  ${tenantChoices
                    .map(
                      (t, i) =>
                        `<option value="${t.id}" ${i === 0 ? "selected" : ""}>${escapeHtml(
                          t.fullName
                        )} (${escapeHtml(t.unitNumber)})</option>`
                    )
                    .join("")}
                </select>
              </div>
              <div>
                <label class="form-label">Channel</label>
                <select id="notif-channel" class="form-select">
                  <option value="IN_APP">In-App Owner Log</option>
                  <option value="EMAIL">Email</option>
                  <option value="WHATSAPP">WhatsApp Business API</option>
                  <option value="SMS">SMS</option>
                </select>
              </div>
              <div>
                <label class="form-label">Notification Type</label>
                <select id="notif-type" class="form-select">
                  <option value="RENT_DUE">Rent Due</option>
                  <option value="RENT_OVERDUE">Rent Overdue</option>
                  <option value="PAYMENT_CONFIRMATION">Payment Confirmation</option>
                  <option value="RENT_INCREASE">Rent Increase</option>
                  <option value="RENT_DECREASE">Rent Decrease</option>
                  <option value="AGREEMENT_EXPIRY">Agreement Expiry</option>
                  <option value="ANNOUNCEMENT">Announcement</option>
                </select>
              </div>
              <div>
                <label class="form-label">Schedule (Optional)</label>
                <input id="notif-schedule" type="datetime-local" class="form-input" />
              </div>
            </div>
            <div><label class="form-label">Subject</label><input id="notif-subject" value="Monthly Rent Reminder" class="form-input" /></div>
            <div><label class="form-label">Message Preview</label><textarea id="notif-message" rows="4" required class="form-textarea">${escapeHtml(
              defaultMsg
            )}</textarea></div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="submit" id="notif-send-btn" class="btn btn-primary btn-md">
                <i data-lucide="send" style="width:16px;height:16px;"></i>Send Notification
              </button>
            </div>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Message Templates (${templates.length})</h3></div>
        <div class="card-content stack-sm" id="templates-list">
          ${templates
            .map(
              (tpl) => `
            <div style="border-radius:6px;border:1px solid var(--border);padding:12px;font-size:12px;" class="stack-sm">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <div style="font-weight:600;">${escapeHtml(tpl.name)} ${renderBadge(
                  tpl.channel,
                  "info"
                )}</div>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="js-load-tpl" data-tpl-id="${tpl.id}" style="border:none;background:none;color:var(--primary);font-weight:500;">Load into Composer</button>
                  <button type="button" class="js-edit-tpl" data-tpl-id="${tpl.id}" style="border:none;background:none;color:var(--secondary);font-weight:500;">Edit</button>
                </div>
              </div>
              <p class="js-tpl-body" data-tpl-id="${tpl.id}" style="color:var(--muted-fg);">${escapeHtml(
                tpl.body
              )}</p>
              <div class="js-tpl-editor hidden stack-sm" data-tpl-id="${tpl.id}">
                <textarea class="form-textarea js-tpl-textarea" data-tpl-id="${tpl.id}">${escapeHtml(
                  tpl.body
                )}</textarea>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="btn btn-primary btn-sm js-save-tpl" data-tpl-id="${tpl.id}">Save Template</button>
                  <button type="button" class="btn btn-outline btn-sm js-cancel-tpl" data-tpl-id="${tpl.id}">Cancel</button>
                </div>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Notification Delivery Log (${notifications.length})</h3></div>
        <div class="card-content">
          ${
            notifications.length === 0
              ? `<div class="empty-state">
                  <div class="empty-state-icon"><i data-lucide="bell" style="width:20px;height:20px;"></i></div>
                  <h3 class="empty-state-title">No notifications sent yet</h3>
                  <p class="empty-state-desc">Use the composer above or automated daily reminders to notify tenants.</p>
                </div>`
              : `<div class="stack-sm">
                  ${notifications
                    .map(
                      (n) => `
                    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;border-bottom:1px solid var(--border);padding-bottom:12px;font-size:12px;">
                      <div class="stack-sm" style="gap:2px;">
                        <div style="display:flex;align-items:center;gap:8px;">
                          <span style="font-weight:600;">${escapeHtml(n.recipientName)}</span>
                          ${renderBadge(n.channel, "neutral")}
                          ${renderStatusBadge(n.status)}
                        </div>
                        <p>${escapeHtml(n.message)}</p>
                        ${n.errorMessage ? `<p style="color:var(--danger);">${escapeHtml(n.errorMessage)}</p>` : ""}
                      </div>
                      <span style="color:var(--muted-fg);">${formatDateTimeIN(
                        n.sentAt ?? n.scheduledFor ?? n.createdAt
                      )}</span>
                    </div>`
                    )
                    .join("")}
                </div>`
          }
        </div>
      </div>
    </div>
  `;

  function applyTenantTemplate(tenantId, tpl) {
    const t = tenantChoices.find((x) => x.id === tenantId);
    if (!t) return;
    const raw =
      tpl?.body ??
      "Hello {{tenantName}}, your monthly rent of {{amount}} for {{propertyName}}, Unit {{unitNumber}}, is due. Thank you.";
    const rendered = raw
      .replaceAll("{{tenantName}}", t.fullName)
      .replaceAll(
        "{{amount}}",
        `₹${Number(t.monthlyRent).toLocaleString("en-IN")}`
      )
      .replaceAll("{{propertyName}}", t.propertyName)
      .replaceAll("{{unitNumber}}", t.unitNumber)
      .replaceAll("{{dueDate}}", "5th of the month");
    document.getElementById("notif-message").value = rendered;
    if (tpl?.subject) document.getElementById("notif-subject").value = tpl.subject;
  }

  document.getElementById("notif-tenant")?.addEventListener("change", (e) => {
    applyTenantTemplate(e.target.value);
  });

  document.querySelectorAll(".js-load-tpl").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tpl = templates.find(
        (x) => x.id === btn.getAttribute("data-tpl-id")
      );
      applyTenantTemplate(document.getElementById("notif-tenant").value, tpl);
    });
  });

  document.querySelectorAll(".js-edit-tpl").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-tpl-id");
      document
        .querySelector(`.js-tpl-editor[data-tpl-id="${id}"]`)
        ?.classList.remove("hidden");
    });
  });

  document.querySelectorAll(".js-cancel-tpl").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-tpl-id");
      document
        .querySelector(`.js-tpl-editor[data-tpl-id="${id}"]`)
        ?.classList.add("hidden");
    });
  });

  document.querySelectorAll(".js-save-tpl").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-tpl-id");
      const body = document.querySelector(
        `.js-tpl-textarea[data-tpl-id="${id}"]`
      ).value;
      await apiPatch("/api/notifications/templates", { id, body });
      await renderNotificationsPage();
    });
  });

  document
    .getElementById("mark-all-read-btn")
    ?.addEventListener("click", async () => {
      await apiPatch("/api/notifications", { markAllRead: true });
      await renderNotificationsPage();
    });

  document
    .getElementById("notif-send-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fb = document.getElementById("notif-feedback");
      const btn = document.getElementById("notif-send-btn");
      const tenantId = document.getElementById("notif-tenant").value;
      const channel = document.getElementById("notif-channel").value;
      const activeTenant = tenantChoices.find((t) => t.id === tenantId);

      const recipientAddress =
        channel === "EMAIL"
          ? activeTenant?.email ?? null
          : channel === "WHATSAPP" || channel === "SMS"
            ? activeTenant?.mobileNumber ?? null
            : null;

      btn.disabled = true;
      try {
        const res = await apiPost("/api/notifications", {
          tenantId: activeTenant?.id ?? null,
          type: document.getElementById("notif-type").value,
          channel,
          recipientName: activeTenant?.fullName ?? "Workspace Owner",
          recipientAddress,
          subject: document.getElementById("notif-subject").value,
          message: document.getElementById("notif-message").value,
          scheduledFor:
            document.getElementById("notif-schedule").value || null,
        });
        fb.className = "alert alert-info";
        fb.textContent = `Notification recorded with status: ${res.notification.status}${
          res.notification.errorMessage
            ? ` (${res.notification.errorMessage})`
            : ""
        }`;
        fb.classList.remove("hidden");
        setTimeout(() => renderNotificationsPage(), 700);
      } catch (err) {
        fb.className = "alert alert-error";
        fb.textContent = err instanceof ApiError ? err.message : "Failed to send";
        fb.classList.remove("hidden");
      } finally {
        btn.disabled = false;
      }
    });

  initIcons();
}

async function renderDocumentsPage() {
  await initAppShell({ activePath: "/documents" });
  const [docRes, propRes, tenRes] = await Promise.all([
    apiGet("/api/documents"),
    apiGet("/api/properties"),
    apiGet("/api/tenants"),
  ]);

  const documents = docRes.documents || [];
  const properties = propRes.properties || [];
  const tenants = tenRes.tenants || [];

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Documents &amp; Agreements</h1>
          <p class="page-header-desc">Private, signed-download repository for rental agreements, tenant IDs, and maintenance invoices.</p>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Upload Document or Agreement</h3></div>
        <div class="card-content">
          <div id="doc-err" class="alert alert-error hidden" style="margin-bottom:16px;"></div>
          <form id="doc-upload-form" class="form-grid-3">
            <div><label class="form-label">Document Name</label><input id="doc-name" placeholder="Lease Agreement — Unit F01" class="form-input" /></div>
            <div>
              <label class="form-label">Category</label>
              <select id="doc-category" class="form-select">
                <option value="RENTAL_AGREEMENT">Rental Agreement</option>
                <option value="TENANT_ID">Tenant ID</option>
                <option value="PROPERTY_DOCUMENT">Property Document</option>
                <option value="PAYMENT_RECEIPT">Payment Receipt</option>
                <option value="MAINTENANCE_INVOICE">Maintenance Invoice</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div><label class="form-label">Expiry Date (Optional)</label><input id="doc-expiry" type="date" class="form-input" /></div>
            <div>
              <label class="form-label">Property (Optional)</label>
              <select id="doc-prop" class="form-select">
                <option value="">None</option>
                ${properties
                  .map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`)
                  .join("")}
              </select>
            </div>
            <div>
              <label class="form-label">Tenant (Optional)</label>
              <select id="doc-tenant" class="form-select">
                <option value="">None</option>
                ${tenants
                  .map(
                    (t) => `<option value="${t.id}">${escapeHtml(t.fullName)}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div>
              <label class="form-label">File (PDF, PNG, JPG, DOCX · max 10 MB) *</label>
              <input id="doc-file" type="file" required accept=".pdf,.png,.jpg,.jpeg,.webp,.docx" class="form-input" style="padding-top:4px;" />
            </div>
            <div class="sm-col-span-3" style="display:flex;justify-content:flex-end;">
              <button type="submit" id="doc-upload-btn" class="btn btn-primary btn-md">
                <i data-lucide="upload" style="width:16px;height:16px;"></i>Upload Securely
              </button>
            </div>
          </form>
        </div>
      </div>

      ${
        documents.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="folder-closed" style="width:20px;height:20px;"></i></div>
              <h3 class="empty-state-title">No documents uploaded yet</h3>
              <p class="empty-state-desc">Upload rental agreements, tenant KYC documents, or property records above.</p>
            </div>`
          : `<div class="table-wrapper"><table class="data-table">
              <thead><tr><th>Document</th><th>Category</th><th>Linked Property / Tenant</th><th>Uploaded</th><th>Expiry</th><th class="text-right">Download</th></tr></thead>
              <tbody>
                ${documents
                  .map(
                    (d) => `<tr>
                      <td style="font-weight:500;">${escapeHtml(d.name)}</td>
                      <td>${renderBadge(d.category.replaceAll("_", " "), "neutral")}</td>
                      <td style="font-size:12px;color:var(--muted-fg);">${escapeHtml(
                        [d.property?.name, d.tenant?.fullName]
                          .filter(Boolean)
                          .join(" · ") || "—"
                      )}</td>
                      <td style="color:var(--muted-fg);">${formatDateIN(d.createdAt)}</td>
                      <td style="color:var(--muted-fg);">${formatDateIN(d.expiryDate)}</td>
                      <td class="text-right">
                        <a href="${d.downloadUrl}" style="display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:500;color:var(--primary);">
                          <i data-lucide="download" style="width:14px;height:14px;"></i>Download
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

  document
    .getElementById("doc-upload-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("doc-err");
      const btn = document.getElementById("doc-upload-btn");
      const fileInput = document.getElementById("doc-file");
      const file = fileInput.files?.[0];
      if (!file) {
        errEl.textContent = "Please choose a file to upload.";
        errEl.classList.remove("hidden");
        return;
      }

      errEl.classList.add("hidden");
      btn.disabled = true;
      btn.textContent = "Uploading...";
      try {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("name", document.getElementById("doc-name").value || file.name);
        fd.append("category", document.getElementById("doc-category").value);
        const pid = document.getElementById("doc-prop").value;
        const tid = document.getElementById("doc-tenant").value;
        const exp = document.getElementById("doc-expiry").value;
        if (pid) fd.append("propertyId", pid);
        if (tid) fd.append("tenantId", tid);
        if (exp) fd.append("expiryDate", exp);

        await apiUpload("/api/documents", fd);
        await renderDocumentsPage();
      } catch (err) {
        errEl.textContent =
          err instanceof ApiError ? err.message : "Upload failed";
        errEl.classList.remove("hidden");
        btn.disabled = false;
        btn.textContent = "Upload Securely";
      }
    });

  initIcons();
}

async function renderMaintenancePage() {
  await initAppShell({ activePath: "/maintenance" });
  const [maintRes, propRes] = await Promise.all([
    apiGet("/api/maintenance"),
    apiGet("/api/properties"),
  ]);
  const tickets = maintRes.tickets || [];
  const props = propRes.properties || [];
  const propDetails = await Promise.all(
    props.map((p) => apiGet(`/api/properties/${p.id}/units`))
  );
  const properties = propDetails.map((d) => ({
    id: d.property.id,
    name: d.property.name,
    units: d.units,
  }));

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Maintenance Requests</h1>
          <p class="page-header-desc">Track property repairs, assign vendors, and resolve unit issues.</p>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Log Maintenance Request</h3></div>
        <div class="card-content">
          <div id="maint-err" class="alert alert-error hidden" style="margin-bottom:12px;"></div>
          <form id="maint-create-form" class="stack-md">
            <div class="form-grid-4">
              <div>
                <label class="form-label">Property *</label>
                <select id="m-prop" required class="form-select">
                  <option value="">Select property...</option>
                  ${properties
                    .map(
                      (p, i) =>
                        `<option value="${p.id}" ${i === 0 ? "selected" : ""}>${escapeHtml(
                          p.name
                        )}</option>`
                    )
                    .join("")}
                </select>
              </div>
              <div>
                <label class="form-label">Unit (Optional)</label>
                <select id="m-unit" class="form-select"></select>
              </div>
              <div>
                <label class="form-label">Priority</label>
                <select id="m-priority" class="form-select">
                  <option value="LOW">Low</option>
                  <option value="MEDIUM" selected>Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
              <div><label class="form-label">Assigned Vendor / Technician</label><input id="m-vendor" placeholder="Ramesh Plumbing" class="form-input" /></div>
            </div>

            <div class="form-grid-3">
              <div class="sm-col-span-2"><label class="form-label">Issue Title *</label><input id="m-title" required placeholder="Water seepage in master bathroom" class="form-input" /></div>
              <div><label class="form-label">Estimated Cost (₹)</label><input id="m-cost" type="number" min="0" placeholder="2500" class="form-input" /></div>
            </div>
            <div><label class="form-label">Issue Description *</label><textarea id="m-desc" required placeholder="Detailed description of issue and access instructions..." class="form-textarea"></textarea></div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="submit" id="maint-submit-btn" class="btn btn-primary btn-md" ${
                properties.length === 0 ? "disabled" : ""
              }><i data-lucide="plus" style="width:16px;height:16px;"></i>Log Ticket</button>
            </div>
          </form>
        </div>
      </div>

      ${
        tickets.length === 0
          ? `<div class="card" style="border-style:dashed;padding:32px;text-align:center;font-size:14px;color:var(--muted-fg);">No maintenance requests logged yet.</div>`
          : `<div class="table-wrapper"><table class="data-table">
              <thead><tr><th>Issue</th><th>Property · Unit</th><th>Priority</th><th>Assigned</th><th class="text-right">Est. Cost</th><th>Reported</th><th>Status</th><th>Update</th></tr></thead>
              <tbody>
                ${tickets
                  .map(
                    (t) => `<tr>
                      <td><p style="font-weight:500;">${escapeHtml(
                        t.title
                      )}</p><p style="font-size:12px;color:var(--muted-fg);">${escapeHtml(
                        t.description
                      )}</p></td>
                      <td style="color:var(--muted-fg);">${escapeHtml(t.property.name)}${
                        t.unit ? ` · ${escapeHtml(t.unit.unitNumber)}` : ""
                      }</td>
                      <td>${renderStatusBadge(t.priority)}</td>
                      <td style="color:var(--muted-fg);">${escapeHtml(
                        t.assignedTo || "Unassigned"
                      )}</td>
                      <td class="text-right tabular-nums">${
                        t.estimatedCost ? formatINR(t.estimatedCost) : "—"
                      }</td>
                      <td style="color:var(--muted-fg);">${formatDateIN(t.reportedAt)}</td>
                      <td>${renderStatusBadge(t.status)}</td>
                      <td>
                        <select class="form-select js-maint-status" data-ticket-id="${t.id}" style="height:32px;width:9rem;font-size:12px;">
                          <option value="OPEN" ${t.status === "OPEN" ? "selected" : ""}>OPEN</option>
                          <option value="IN_PROGRESS" ${t.status === "IN_PROGRESS" ? "selected" : ""}>IN_PROGRESS</option>
                          <option value="WAITING" ${t.status === "WAITING" ? "selected" : ""}>WAITING</option>
                          <option value="RESOLVED" ${t.status === "RESOLVED" ? "selected" : ""}>RESOLVED</option>
                          <option value="CLOSED" ${t.status === "CLOSED" ? "selected" : ""}>CLOSED</option>
                        </select>
                      </td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table></div>`
      }
    </div>
  `;

  const propSel = document.getElementById("m-prop");
  const unitSel = document.getElementById("m-unit");
  function syncUnits() {
    const p = properties.find((x) => x.id === propSel.value);
    unitSel.innerHTML =
      `<option value="">Common Area / Building</option>` +
      (p?.units || [])
        .map(
          (u) =>
            `<option value="${u.id}">Unit ${escapeHtml(u.unitNumber)}</option>`
        )
        .join("");
  }
  syncUnits();
  propSel.addEventListener("change", syncUnits);

  document
    .getElementById("maint-create-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("maint-err");
      const btn = document.getElementById("maint-submit-btn");
      errEl.classList.add("hidden");
      btn.disabled = true;
      btn.textContent = "Saving...";
      try {
        const costVal = document.getElementById("m-cost").value;
        await apiPost("/api/maintenance", {
          propertyId: propSel.value,
          unitId: unitSel.value || null,
          title: document.getElementById("m-title").value,
          description: document.getElementById("m-desc").value,
          priority: document.getElementById("m-priority").value,
          assignedTo: document.getElementById("m-vendor").value || null,
          estimatedCost: costVal ? Number(costVal) : null,
        });
        await renderMaintenancePage();
      } catch (err) {
        errEl.textContent =
          err instanceof ApiError ? err.message : "Failed to log ticket";
        errEl.classList.remove("hidden");
        btn.disabled = false;
        btn.textContent = "Log Ticket";
      }
    });

  document.querySelectorAll(".js-maint-status").forEach((sel) => {
    sel.addEventListener("change", async (e) => {
      await apiPatch("/api/maintenance", {
        id: sel.getAttribute("data-ticket-id"),
        status: e.target.value,
      });
      await renderMaintenancePage();
    });
  });

  initIcons();
}

async function renderExpensesPage() {
  await initAppShell({ activePath: "/expenses" });
  const { expenses, properties, totals } = await apiGet("/api/expenses");
  const today = todayISODate();

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Property Expenses &amp; Net Operating Income</h1>
          <p class="page-header-desc">Rental income and property expenses are tracked separately with real-time NOI calculation.</p>
        </div>
      </div>

      <div class="grid-3col">
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Total Rental Income</p><p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;color:var(--primary);">${formatINR(
          totals.totalIncome
        )}</p></div></div>
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Total Property Expenses</p><p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;color:var(--danger);">${formatINR(
          totals.totalExpenses
        )}</p></div></div>
        <div class="card"><div class="card-content" style="padding:16px;"><p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Net Operating Income (NOI)</p><p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;">${formatINR(
          totals.netOperatingIncome
        )}</p></div></div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Record Property Expense</h3></div>
        <div class="card-content">
          <div id="exp-err" class="alert alert-error hidden" style="margin-bottom:12px;"></div>
          <form id="expense-create-form" class="form-grid-3">
            <div>
              <label class="form-label">Property *</label>
              <select id="exp-prop" required class="form-select">
                <option value="">Select property...</option>
                ${properties
                  .map(
                    (p, i) =>
                      `<option value="${p.id}" ${i === 0 ? "selected" : ""}>${escapeHtml(
                        p.name
                      )}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div>
              <label class="form-label">Category</label>
              <select id="exp-cat" class="form-select">
                <option value="MAINTENANCE">Maintenance</option>
                <option value="REPAIR">Repair</option>
                <option value="UTILITY">Utility</option>
                <option value="TAX">Property Tax</option>
                <option value="INSURANCE">Insurance</option>
                <option value="CLEANING">Cleaning</option>
                <option value="SECURITY">Security</option>
                <option value="MANAGEMENT_FEE">Management Fee</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div><label class="form-label">Amount (₹) *</label><input id="exp-amt" type="number" step="0.01" min="1" required placeholder="3500" class="form-input" /></div>
            <div><label class="form-label">Expense Date *</label><input id="exp-date" type="date" required value="${today}" class="form-input" /></div>
            <div><label class="form-label">Vendor Name</label><input id="exp-vendor" placeholder="BBMP / Bescom / Local Contractor" class="form-input" /></div>
            <div><label class="form-label">Description *</label><input id="exp-desc" required placeholder="Water pump servicing" class="form-input" /></div>
            <div class="sm-col-span-3" style="display:flex;justify-content:flex-end;">
              <button type="submit" id="exp-submit-btn" class="btn btn-primary btn-md" ${
                properties.length === 0 ? "disabled" : ""
              }><i data-lucide="plus" style="width:16px;height:16px;"></i>Record Expense</button>
            </div>
          </form>
        </div>
      </div>

      ${
        expenses.length === 0
          ? `<div class="card" style="border-style:dashed;padding:32px;text-align:center;font-size:14px;color:var(--muted-fg);">No property expenses recorded yet.</div>`
          : `<div class="table-wrapper"><table class="data-table">
              <thead><tr><th>Date</th><th>Property</th><th>Category</th><th>Vendor</th><th>Description</th><th class="text-right">Amount</th></tr></thead>
              <tbody>
                ${expenses
                  .map(
                    (e) => `<tr>
                      <td style="color:var(--muted-fg);">${formatDateIN(e.expenseDate)}</td>
                      <td style="font-weight:500;">${escapeHtml(e.property.name)}</td>
                      <td>${escapeHtml(e.category.replaceAll("_", " "))}</td>
                      <td style="color:var(--muted-fg);">${escapeHtml(e.vendorName || "—")}</td>
                      <td>${escapeHtml(e.description)}</td>
                      <td class="text-right tabular-nums" style="font-weight:600;color:var(--danger);">${formatINR(
                        e.amount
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
    .getElementById("expense-create-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("exp-err");
      const btn = document.getElementById("exp-submit-btn");
      errEl.classList.add("hidden");
      btn.disabled = true;
      btn.textContent = "Saving...";
      try {
        await apiPost("/api/expenses", {
          propertyId: document.getElementById("exp-prop").value,
          category: document.getElementById("exp-cat").value,
          amount: Number(document.getElementById("exp-amt").value),
          expenseDate: document.getElementById("exp-date").value,
          vendorName: document.getElementById("exp-vendor").value || null,
          description: document.getElementById("exp-desc").value,
        });
        await renderExpensesPage();
      } catch (err) {
        errEl.textContent =
          err instanceof ApiError ? err.message : "Failed to record expense";
        errEl.classList.remove("hidden");
        btn.disabled = false;
        btn.textContent = "Record Expense";
      }
    });

  initIcons();
}

async function renderSettingsPage() {
  await initAppShell({ activePath: "/settings" });
  const { organization, user } = await apiGet("/api/settings");

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg" style="max-width:56rem;">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Workspace &amp; Account Settings</h1>
          <p class="page-header-desc">Configure organization branding, Indian locale defaults (INR · IST · DD/MM/YYYY), and account security.</p>
        </div>
      </div>

      <div id="settings-ok" class="alert alert-success hidden"></div>
      <div id="settings-err" class="alert alert-error hidden"></div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Workspace &amp; Receipt Branding</h3></div>
        <div class="card-content">
          <form id="org-settings-form" class="stack-md">
            <div class="form-grid-2">
              <div><label class="form-label">Workspace / Company Name</label><input id="org-name" required value="${escapeHtml(
                organization.name
              )}" class="form-input" /></div>
              <div><label class="form-label">Business Email</label><input id="org-email" type="email" value="${escapeHtml(
                organization.businessEmail || ""
              )}" class="form-input" /></div>
              <div><label class="form-label">Business Phone</label><input id="org-phone" value="${escapeHtml(
                organization.businessPhone || ""
              )}" class="form-input" /></div>
              <div><label class="form-label">Reminder Days Before Due Date</label><input id="org-days" type="number" min="0" max="30" value="${
                organization.reminderDaysBefore
              }" class="form-input" /></div>
              <div><label class="form-label">GST Number (Optional)</label><input id="org-gst" value="${escapeHtml(
                organization.gstNumber || ""
              )}" class="form-input" /></div>
              <div><label class="form-label">PAN Number (Optional)</label><input id="org-pan" value="${escapeHtml(
                organization.panNumber || ""
              )}" class="form-input" /></div>
            </div>
            <div><label class="form-label">Registered Business Address</label><textarea id="org-addr" class="form-textarea">${escapeHtml(
              organization.businessAddress || ""
            )}</textarea></div>
            <label style="display:flex;align-items:center;gap:8px;font-size:12px;">
              <input type="checkbox" id="org-auto-reminders" ${
                organization.autoReminders ? "checked" : ""
              } />
              Enable automatic daily billing, overdue detection, and expiry reminders
            </label>
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding-top:8px;">
              <button type="button" id="run-daily-jobs-btn" class="btn btn-outline btn-md">Run Daily Automation Now</button>
              <button type="submit" class="btn btn-primary btn-md">Save Workspace Settings</button>
            </div>
          </form>
        </div>
      </div>

      <div class="form-grid-2">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Owner Profile</h3></div>
          <div class="card-content">
            <form id="profile-form" class="stack-md">
              <div><label class="form-label">Email</label><input value="${escapeHtml(
                user.email
              )}" disabled class="form-input" /></div>
              <div><label class="form-label">Full Name</label><input id="prof-name" required value="${escapeHtml(
                user.name
              )}" class="form-input" /></div>
              <div><label class="form-label">Phone</label><input id="prof-phone" value="${escapeHtml(
                user.phone || ""
              )}" class="form-input" /></div>
              <button type="submit" class="btn btn-primary btn-md">Update Profile</button>
            </form>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><h3 class="card-title">Change Password</h3></div>
          <div class="card-content">
            <form id="password-form" class="stack-md">
              <div><label class="form-label">Current Password</label><input id="pw-cur" type="password" required class="form-input" /></div>
              <div><label class="form-label">New Password (min 8 chars)</label><input id="pw-new" type="password" required minlength="8" class="form-input" /></div>
              <button type="submit" class="btn btn-outline btn-md">Change Password</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;

  const okEl = document.getElementById("settings-ok");
  const errEl = document.getElementById("settings-err");
  const showOk = (m) => {
    errEl.classList.add("hidden");
    okEl.textContent = m;
    okEl.classList.remove("hidden");
  };
  const showErr = (m) => {
    okEl.classList.add("hidden");
    errEl.textContent = m;
    errEl.classList.remove("hidden");
  };

  document
    .getElementById("org-settings-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await apiPatch("/api/settings", {
          name: document.getElementById("org-name").value,
          businessEmail: document.getElementById("org-email").value,
          businessPhone: document.getElementById("org-phone").value,
          businessAddress: document.getElementById("org-addr").value,
          gstNumber: document.getElementById("org-gst").value,
          panNumber: document.getElementById("org-pan").value,
          autoReminders: document.getElementById("org-auto-reminders").checked,
          reminderDaysBefore: Number(
            document.getElementById("org-days").value || 3
          ),
        });
        showOk("Workspace settings saved.");
      } catch (err) {
        showErr(
          err instanceof ApiError ? err.message : "Failed to update workspace settings"
        );
      }
    });

  document
    .getElementById("profile-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await apiPatch("/api/auth/me", {
          name: document.getElementById("prof-name").value,
          phone: document.getElementById("prof-phone").value || null,
        });
        showOk("Owner profile updated.");
      } catch (err) {
        showErr(err instanceof ApiError ? err.message : "Failed to update profile");
      }
    });

  document
    .getElementById("password-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await apiPatch("/api/auth/me", {
          action: "change_password",
          currentPassword: document.getElementById("pw-cur").value,
          newPassword: document.getElementById("pw-new").value,
        });
        document.getElementById("pw-cur").value = "";
        document.getElementById("pw-new").value = "";
        showOk("Password updated and other active sessions revoked.");
      } catch (err) {
        showErr(err instanceof ApiError ? err.message : "Failed to change password");
      }
    });

  document
    .getElementById("run-daily-jobs-btn")
    ?.addEventListener("click", async () => {
      try {
        const d = await apiPost("/api/jobs/daily", {});
        if (d.skipped) {
          showOk(`Daily job already completed for today (${d.job?.runKey}).`);
        } else {
          showOk(
            `Daily automation complete: ${d.summary?.totalInvoicesCreated ?? 0} invoice(s) generated, ${d.summary?.totalOverdueMarked ?? 0} overdue marked.`
          );
        }
      } catch (err) {
        showErr(
          err instanceof ApiError ? err.message : "Failed to run daily automation"
        );
      }
    });

  initIcons();
}

const pageType = document.body.getAttribute("data-page");
if (pageType === "notifications") renderNotificationsPage();
else if (pageType === "documents") renderDocumentsPage();
else if (pageType === "maintenance") renderMaintenancePage();
else if (pageType === "expenses") renderExpensesPage();
else if (pageType === "settings") renderSettingsPage();
