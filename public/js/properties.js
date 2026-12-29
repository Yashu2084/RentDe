import { apiGet, apiPatch, apiPost, ApiError } from "./api.js";
import { initAppShell } from "./navigation.js";
import {
  escapeHtml,
  formatDateIN,
  formatINR,
  getQueryParam,
  initIcons,
  renderBadge,
  renderStatusBadge,
} from "./format.js";

function getPropertyIdFromLocation() {
  const queryId = getQueryParam("id");
  if (queryId) return queryId;
  const parts = window.location.pathname.split("/").filter(Boolean);
  if (parts[0] === "properties" && parts[1] && parts[1] !== "new") {
    return parts[1];
  }
  return null;
}

async function renderPropertiesList() {
  await initAppShell({ activePath: "/properties" });
  const search = getQueryParam("search") || "";
  const type = getQueryParam("type") || "ALL";
  const qs = new URLSearchParams();
  if (search) qs.set("search", search);
  if (type && type !== "ALL") qs.set("type", type);

  const { properties } = await apiGet(`/api/properties?${qs.toString()}`);
  const totals = properties.reduce(
    (acc, p) => {
      acc.units += p.metrics.totalUnits;
      acc.occupied += p.metrics.occupiedUnits;
      acc.expected += p.metrics.expectedMonthlyRent;
      acc.outstanding += p.metrics.outstandingRent;
      return acc;
    },
    { units: 0, occupied: 0, expected: 0, outstanding: 0 }
  );

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Properties</h1>
          <p class="page-header-desc">Manage buildings, apartments, commercial complexes, and rental units.</p>
        </div>
        <div class="page-header-actions">
          <a href="/properties/new" class="btn btn-primary btn-md">
            <i data-lucide="plus" style="width:16px;height:16px;"></i>
            Add Property
          </a>
        </div>
      </div>

      <div class="kpi-grid-4">
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Total Properties</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;">${properties.length}</p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Portfolio Units</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;">${totals.occupied} / ${totals.units} <span style="font-size:12px;font-weight:400;color:var(--muted-fg);">occupied</span></p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Expected Monthly Rent</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;color:var(--primary);">${formatINR(totals.expected)}</p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Outstanding Rent</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;color:var(--danger);">${formatINR(totals.outstanding)}</p>
        </div></div>
      </div>

      <form id="properties-filter-form" class="filter-bar">
        <input type="search" id="prop-search" value="${escapeHtml(search)}" placeholder="Search property name, city, or address..." class="form-input" style="flex:1;" />
        <select id="prop-type" class="form-select" style="width:auto;min-width:180px;">
          <option value="ALL" ${type === "ALL" ? "selected" : ""}>All Types</option>
          <option value="APARTMENT" ${type === "APARTMENT" ? "selected" : ""}>Apartment</option>
          <option value="INDEPENDENT_HOUSE" ${type === "INDEPENDENT_HOUSE" ? "selected" : ""}>Independent House</option>
          <option value="RESIDENTIAL_BUILDING" ${type === "RESIDENTIAL_BUILDING" ? "selected" : ""}>Residential Building</option>
          <option value="COMMERCIAL_BUILDING" ${type === "COMMERCIAL_BUILDING" ? "selected" : ""}>Commercial Building</option>
          <option value="SHOP" ${type === "SHOP" ? "selected" : ""}>Shop</option>
          <option value="OFFICE" ${type === "OFFICE" ? "selected" : ""}>Office</option>
          <option value="PG" ${type === "PG" ? "selected" : ""}>PG</option>
          <option value="HOSTEL" ${type === "HOSTEL" ? "selected" : ""}>Hostel</option>
          <option value="OTHER" ${type === "OTHER" ? "selected" : ""}>Other</option>
        </select>
        <button type="submit" class="btn btn-outline btn-md" style="background:var(--surface-muted);">Filter</button>
      </form>

      ${
        properties.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="building-2" style="width:20px;height:20px;"></i></div>
              <h3 class="empty-state-title">No properties added yet</h3>
              <p class="empty-state-desc">Add your first rental building, apartment, or commercial property to start creating units and assigning tenants.</p>
              <div class="empty-state-action">
                <a href="/properties/new" class="btn btn-primary btn-md"><i data-lucide="plus" style="width:16px;height:16px;"></i>Add your first property</a>
              </div>
            </div>`
          : `<div class="grid-3col">
              ${properties
                .map(
                  (property) => `
                  <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;">
                    <div class="card-content stack-md">
                      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
                        <div>
                          <a href="/properties/${property.id}" style="font-size:16px;font-weight:600;color:var(--foreground);">${escapeHtml(
                            property.name
                          )}</a>
                          <p style="margin-top:4px;display:flex;align-items:center;gap:4px;font-size:12px;color:var(--muted-fg);">
                            <i data-lucide="map-pin" style="width:14px;height:14px;flex-shrink:0;"></i>
                            ${escapeHtml(property.city)}, ${escapeHtml(
                              property.state
                            )} — ${escapeHtml(property.pinCode)}
                          </p>
                        </div>
                        ${renderBadge(property.propertyType.replaceAll("_", " "), "neutral")}
                      </div>

                      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;border-radius:6px;border:1px solid var(--border);background:var(--surface-muted);padding:12px;text-align:center;">
                        <div><p style="font-size:11px;color:var(--muted-fg);">Units</p><p class="tabular-nums" style="font-size:14px;font-weight:600;">${
                          property.metrics.totalUnits
                        }</p></div>
                        <div><p style="font-size:11px;color:var(--muted-fg);">Occupied</p><p class="tabular-nums" style="font-size:14px;font-weight:600;color:var(--primary);">${
                          property.metrics.occupiedUnits
                        } (${property.metrics.occupancyRate}%)</p></div>
                        <div><p style="font-size:11px;color:var(--muted-fg);">Vacant</p><p class="tabular-nums" style="font-size:14px;font-weight:600;">${
                          property.metrics.vacantUnits
                        }</p></div>
                      </div>

                      <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;">
                        <div>
                          <p style="color:var(--muted-fg);">Monthly Expected</p>
                          <p class="tabular-nums" style="font-weight:600;">${formatINR(
                            property.metrics.expectedMonthlyRent
                          )}</p>
                        </div>
                        <div style="text-align:right;">
                          <p style="color:var(--muted-fg);">Outstanding</p>
                          <p class="tabular-nums" style="font-weight:600;color:${
                            property.metrics.outstandingRent > 0 ? "var(--danger)" : "var(--foreground)"
                          };">${formatINR(property.metrics.outstandingRent)}</p>
                        </div>
                      </div>

                      <div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--border);padding-top:12px;">
                        <a href="/properties/${property.id}/units" style="font-size:12px;font-weight:500;color:var(--secondary);">Manage Units</a>
                        <a href="/properties/${property.id}" style="display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:500;color:var(--primary);">
                          Property Dashboard <i data-lucide="arrow-up-right" style="width:14px;height:14px;"></i>
                        </a>
                      </div>
                    </div>
                  </div>`
                )
                .join("")}
            </div>`
      }
    </div>
  `;

  document
    .getElementById("properties-filter-form")
    ?.addEventListener("submit", (e) => {
      e.preventDefault();
      const s = document.getElementById("prop-search").value.trim();
      const t = document.getElementById("prop-type").value;
      const params = new URLSearchParams();
      if (s) params.set("search", s);
      if (t && t !== "ALL") params.set("type", t);
      window.location.href = `/properties${params.toString() ? `?${params.toString()}` : ""}`;
    });
  initIcons();
}

async function renderNewProperty() {
  await initAppShell({ activePath: "/properties" });
  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <a href="/properties" class="back-link"><i data-lucide="arrow-left" style="width:14px;height:14px;"></i>Back to Properties</a>
      <div class="page-header">
        <div>
          <h1 class="page-header-title">Add New Property</h1>
          <p class="page-header-desc">Register a building, apartment, shop, or house in your workspace.</p>
        </div>
      </div>

      <div class="card" style="max-width:48rem;">
        <div class="card-content">
          <div id="form-error" class="alert alert-error hidden" style="margin-bottom:16px;"></div>
          <form id="new-property-form" class="stack-md">
            <div class="form-grid-2">
              <div><label for="name" class="form-label">Property Name *</label><input id="name" required placeholder="Green Residency" class="form-input" /></div>
              <div>
                <label for="propertyType" class="form-label">Property Type *</label>
                <select id="propertyType" class="form-select">
                  <option value="APARTMENT">Apartment</option>
                  <option value="INDEPENDENT_HOUSE">Independent House</option>
                  <option value="RESIDENTIAL_BUILDING">Residential Building</option>
                  <option value="COMMERCIAL_BUILDING">Commercial Building</option>
                  <option value="SHOP">Shop</option>
                  <option value="OFFICE">Office</option>
                  <option value="PG">PG</option>
                  <option value="HOSTEL">Hostel</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
            <div><label for="addressLine1" class="form-label">Address Line 1 *</label><input id="addressLine1" required placeholder="42, 4th Cross, Indiranagar" class="form-input" /></div>
            <div><label for="addressLine2" class="form-label">Address Line 2 (Optional)</label><input id="addressLine2" placeholder="Near Metro Station" class="form-input" /></div>
            <div class="form-grid-3">
              <div><label for="city" class="form-label">City *</label><input id="city" required placeholder="Bengaluru" class="form-input" /></div>
              <div><label for="state" class="form-label">State *</label><input id="state" required placeholder="Karnataka" class="form-input" /></div>
              <div><label for="pinCode" class="form-label">PIN Code *</label><input id="pinCode" required pattern="[1-9][0-9]{5}" placeholder="560038" class="form-input" /></div>
            </div>
            <div class="form-grid-2">
              <div><label for="numberOfFloors" class="form-label">Number of Floors</label><input id="numberOfFloors" type="number" min="1" value="1" class="form-input" /></div>
              <div><label for="totalUnitsTarget" class="form-label">Planned Total Units</label><input id="totalUnitsTarget" type="number" min="1" value="1" class="form-input" /></div>
            </div>
            <div><label for="ownershipDetails" class="form-label">Ownership Details</label><input id="ownershipDetails" placeholder="Sole Owner / Jointly Held / Partnership" class="form-input" /></div>
            <div><label for="description" class="form-label">Description</label><textarea id="description" placeholder="Key amenities, parking details, water/power notes..." class="form-textarea"></textarea></div>
            <div><label for="notes" class="form-label">Internal Notes</label><textarea id="notes" placeholder="Private notes for property management..." class="form-textarea"></textarea></div>
            <div style="display:flex;justify-content:flex-end;gap:12px;padding-top:8px;">
              <a href="/properties" class="btn btn-outline btn-md">Cancel</a>
              <button type="submit" id="save-prop-btn" class="btn btn-primary btn-md">Save &amp; Add Units</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;

  document
    .getElementById("new-property-form")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("form-error");
      const btn = document.getElementById("save-prop-btn");
      errEl.classList.add("hidden");
      btn.disabled = true;
      btn.textContent = "Saving Property...";
      try {
        const res = await apiPost("/api/properties", {
          name: document.getElementById("name").value,
          propertyType: document.getElementById("propertyType").value,
          addressLine1: document.getElementById("addressLine1").value,
          addressLine2: document.getElementById("addressLine2").value || null,
          city: document.getElementById("city").value,
          state: document.getElementById("state").value,
          pinCode: document.getElementById("pinCode").value,
          numberOfFloors: Number(document.getElementById("numberOfFloors").value),
          totalUnitsTarget: Number(
            document.getElementById("totalUnitsTarget").value
          ),
          ownershipDetails:
            document.getElementById("ownershipDetails").value || null,
          description: document.getElementById("description").value || null,
          notes: document.getElementById("notes").value || null,
        });
        window.location.href = `/properties/${res.property.id}/units`;
      } catch (err) {
        errEl.textContent =
          err instanceof ApiError ? err.message : "Network error while saving property.";
        errEl.classList.remove("hidden");
        btn.disabled = false;
        btn.textContent = "Save & Add Units";
      }
    });
  initIcons();
}

async function renderPropertyDetail() {
  await initAppShell({ activePath: "/properties" });
  const id = getPropertyIdFromLocation();
  if (!id) {
    window.location.href = "/properties";
    return;
  }

  let data;
  try {
    data = await apiGet(`/api/properties/${id}`);
  } catch {
    document.getElementById("app-content-mount").innerHTML =
      `<div class="alert alert-error">Property not found or access denied.</div>`;
    return;
  }

  const { property, metrics, currentTenants } = data;
  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <a href="/properties" class="back-link"><i data-lucide="arrow-left" style="width:14px;height:14px;"></i>Back to Properties</a>
      <div class="page-header">
        <div>
          <h1 class="page-header-title">${escapeHtml(property.name)}</h1>
          <p class="page-header-desc">${escapeHtml(property.addressLine1)}, ${escapeHtml(
            property.city
          )}, ${escapeHtml(property.state)} — ${escapeHtml(property.pinCode)}</p>
        </div>
        <div class="page-header-actions">
          <button type="button" id="toggle-edit-prop" class="btn btn-outline btn-md">Edit Property</button>
          <a href="/properties/${property.id}/units" class="btn btn-outline btn-md">Manage Units</a>
          <a href="/tenants/new?propertyId=${property.id}" class="btn btn-primary btn-md">
            <i data-lucide="plus" style="width:16px;height:16px;"></i>Assign Tenant
          </a>
        </div>
      </div>

      <div id="edit-prop-card" class="card hidden">
        <div class="card-header"><h3 class="card-title">Edit Property Details</h3></div>
        <div class="card-content">
          <div id="edit-prop-err" class="alert alert-error hidden" style="margin-bottom:12px;"></div>
          <form id="edit-prop-form" class="stack-md">
            <div class="form-grid-3">
              <div><label class="form-label">Name</label><input id="ep-name" class="form-input" required value="${escapeHtml(property.name)}" /></div>
              <div><label class="form-label">City</label><input id="ep-city" class="form-input" required value="${escapeHtml(property.city)}" /></div>
              <div><label class="form-label">PIN Code</label><input id="ep-pin" class="form-input" required pattern="[1-9][0-9]{5}" value="${escapeHtml(property.pinCode)}" /></div>
            </div>
            <div><label class="form-label">Address Line 1</label><input id="ep-addr" class="form-input" required value="${escapeHtml(property.addressLine1)}" /></div>
            <div style="display:flex;gap:8px;justify-content:flex-end;">
              <button type="button" id="cancel-edit-prop" class="btn btn-outline btn-sm">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
            </div>
          </form>
        </div>
      </div>

      <div class="kpi-grid-4">
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Occupancy</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;">${metrics.occupancyRate}%</p>
          <p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">${metrics.occupiedUnits} occupied · ${metrics.vacantUnits} vacant · ${metrics.maintenanceUnits} maint.</p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Expected Monthly Rent</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;">${formatINR(metrics.expectedMonthlyRent)}</p>
          <p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">Across ${currentTenants.length} active tenancies</p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Collected Rental Income</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;color:var(--primary);">${formatINR(metrics.collectedRentalIncome)}</p>
          <p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">Outstanding: ${formatINR(metrics.outstandingRent)}</p>
        </div></div>
        <div class="card"><div class="card-content" style="padding:16px;">
          <p style="font-size:12px;font-weight:500;color:var(--muted-fg);">Property Expenses</p>
          <p class="tabular-nums" style="margin-top:4px;font-size:24px;font-weight:600;">${formatINR(metrics.totalExpenses)}</p>
          <p style="margin-top:4px;font-size:12px;color:var(--muted-fg);">${property.expenses.length} recent expense entries</p>
        </div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Rental Units (${property.units.length})</h3>
          <a href="/properties/${property.id}/units" style="font-size:12px;font-weight:500;color:var(--primary);">Add / Edit Units</a>
        </div>
        <div class="card-content-flush">
          ${
            property.units.length === 0
              ? `<div style="padding:24px;"><div class="empty-state">
                  <div class="empty-state-icon"><i data-lucide="building-2" style="width:20px;height:20px;"></i></div>
                  <h3 class="empty-state-title">No rental units configured</h3>
                  <p class="empty-state-desc">Add individual flats, rooms, or shops under this property.</p>
                  <div class="empty-state-action"><a href="/properties/${property.id}/units" class="btn btn-primary btn-md">Add Units</a></div>
                </div></div>`
              : `<div class="table-wrapper table-wrapper-flush"><table class="data-table">
                  <thead><tr><th>Unit</th><th>Floor</th><th>Type</th><th>Status</th><th>Current Tenant</th><th class="text-right">Default Rent</th></tr></thead>
                  <tbody>
                    ${property.units
                      .map((u) => {
                        const activeTen = u.tenancies?.[0];
                        return `<tr>
                          <td style="font-weight:500;">${escapeHtml(u.unitNumber)}</td>
                          <td style="color:var(--muted-fg);">${escapeHtml(u.floor)}</td>
                          <td style="color:var(--muted-fg);">${escapeHtml(u.unitType)}</td>
                          <td>${renderStatusBadge(u.status)}</td>
                          <td>${
                            activeTen
                              ? `<a href="/tenants/${activeTen.tenant.id}" style="font-weight:500;color:var(--primary);">${escapeHtml(
                                  activeTen.tenant.fullName
                                )}</a>`
                              : `<span style="font-size:12px;color:var(--muted-fg);">—</span>`
                          }</td>
                          <td class="text-right tabular-nums" style="font-weight:500;">${formatINR(
                            u.defaultRent
                          )}</td>
                        </tr>`;
                      })
                      .join("")}
                  </tbody>
                </table></div>`
          }
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Current Tenants (${currentTenants.length})</h3></div>
        <div class="card-content-flush">
          ${
            currentTenants.length === 0
              ? `<p style="padding:20px;font-size:14px;color:var(--muted-fg);">No active tenants assigned to this property yet.</p>`
              : `<div class="table-wrapper table-wrapper-flush"><table class="data-table">
                  <thead><tr><th>Tenant</th><th>Unit</th><th>Move-in Date</th><th>Status</th><th class="text-right">Monthly Rent</th></tr></thead>
                  <tbody>
                    ${currentTenants
                      .map(
                        (t) => `<tr>
                          <td><a href="/tenants/${t.tenant.id}" style="font-weight:500;color:var(--primary);">${escapeHtml(
                            t.tenant.fullName
                          )}</a></td>
                          <td>${escapeHtml(t.unit.unitNumber)}</td>
                          <td style="color:var(--muted-fg);">${formatDateIN(t.moveInDate)}</td>
                          <td>${renderStatusBadge(t.status)}</td>
                          <td class="text-right tabular-nums" style="font-weight:500;">${formatINR(
                            t.monthlyRent
                          )}</td>
                        </tr>`
                      )
                      .join("")}
                  </tbody>
                </table></div>`
          }
        </div>
      </div>
    </div>
  `;

  const editCard = document.getElementById("edit-prop-card");
  document.getElementById("toggle-edit-prop")?.addEventListener("click", () => {
    editCard.classList.toggle("hidden");
  });
  document.getElementById("cancel-edit-prop")?.addEventListener("click", () => {
    editCard.classList.add("hidden");
  });
  document.getElementById("edit-prop-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("edit-prop-err");
    errEl.classList.add("hidden");
    try {
      await apiPatch(`/api/properties/${property.id}`, {
        name: document.getElementById("ep-name").value,
        city: document.getElementById("ep-city").value,
        pinCode: document.getElementById("ep-pin").value,
        addressLine1: document.getElementById("ep-addr").value,
      });
      await renderPropertyDetail();
    } catch (err) {
      errEl.textContent = err instanceof ApiError ? err.message : "Update failed";
      errEl.classList.remove("hidden");
    }
  });
  initIcons();
}

async function renderPropertyUnits() {
  await initAppShell({ activePath: "/properties" });
  const id = getPropertyIdFromLocation();
  if (!id) {
    window.location.href = "/properties";
    return;
  }

  let data;
  try {
    data = await apiGet(`/api/properties/${id}/units`);
  } catch {
    document.getElementById("app-content-mount").innerHTML =
      `<div class="alert alert-error">Property not found or access denied.</div>`;
    return;
  }

  let units = data.units;
  let statusFilter = "ALL";
  const property = data.property;

  const mount = document.getElementById("app-content-mount");
  mount.innerHTML = `
    <div class="stack-lg">
      <a href="/properties/${property.id}" class="back-link"><i data-lucide="arrow-left" style="width:14px;height:14px;"></i>Back to ${escapeHtml(
        property.name
      )}</a>
      <div class="page-header">
        <div>
          <h1 class="page-header-title">${escapeHtml(property.name)} — Units</h1>
          <p class="page-header-desc">Configure unit numbers, floors, default monthly rent, and occupancy status.</p>
        </div>
      </div>

      <div id="units-error" class="alert alert-error hidden"></div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Add Rental Unit</h3></div>
        <div class="card-content">
          <form id="add-unit-form" class="form-grid-6">
            <div><label for="unitNumber" class="form-label">Unit No *</label><input id="unitNumber" required placeholder="F01" class="form-input" /></div>
            <div><label for="floor" class="form-label">Floor</label><input id="floor" value="Ground" placeholder="1st Floor" class="form-input" /></div>
            <div><label for="unitType" class="form-label">Unit Type</label><input id="unitType" value="2 BHK" placeholder="2 BHK" class="form-input" /></div>
            <div><label for="defaultRent" class="form-label">Default Rent (₹) *</label><input id="defaultRent" type="number" required min="1" placeholder="15000" class="form-input" /></div>
            <div><label for="defaultDeposit" class="form-label">Default Deposit (₹)</label><input id="defaultDeposit" type="number" min="0" placeholder="45000" class="form-input" /></div>
            <div style="display:flex;align-items:flex-end;">
              <button type="submit" id="add-unit-btn" class="btn btn-primary btn-md w-full">
                <i data-lucide="plus" style="width:16px;height:16px;"></i>Add Unit
              </button>
            </div>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title" id="units-count-title">All Units (${units.length})</h3>
          <select id="units-status-filter" class="form-select" style="width:10rem;">
            <option value="ALL">All Statuses</option>
            <option value="VACANT">Vacant</option>
            <option value="OCCUPIED">Occupied</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
        <div class="card-content-flush" id="units-table-wrap"></div>
      </div>
    </div>
  `;

  function renderUnitsTable() {
    const filtered = units.filter((u) =>
      statusFilter === "ALL" ? true : u.status === statusFilter
    );
    document.getElementById("units-count-title").textContent =
      `All Units (${filtered.length})`;
    const wrap = document.getElementById("units-table-wrap");
    if (filtered.length === 0) {
      wrap.innerHTML = `<p style="padding:20px;font-size:14px;color:var(--muted-fg);">No units match the selected filter.</p>`;
      return;
    }

    wrap.innerHTML = `
      <div class="table-wrapper table-wrapper-flush">
        <table class="data-table">
          <thead><tr><th>Unit</th><th>Floor</th><th>Type</th><th>Current Tenant</th><th class="text-right">Default Rent</th><th class="text-right">Deposit</th><th>Status</th><th>Change Status</th></tr></thead>
          <tbody>
            ${filtered
              .map((u) => {
                const tName = u.tenancies?.[0]?.tenant?.fullName || null;
                return `<tr>
                  <td style="font-weight:500;">${escapeHtml(u.unitNumber)}</td>
                  <td style="color:var(--muted-fg);">${escapeHtml(u.floor)}</td>
                  <td style="color:var(--muted-fg);">${escapeHtml(u.unitType)}</td>
                  <td>${tName ? escapeHtml(tName) : `<span style="font-size:12px;color:var(--muted-fg);">Vacant</span>`}</td>
                  <td class="text-right tabular-nums" style="font-weight:500;">${formatINR(u.defaultRent)}</td>
                  <td class="text-right tabular-nums" style="color:var(--muted-fg);">${formatINR(u.defaultDeposit)}</td>
                  <td>${renderStatusBadge(u.status)}</td>
                  <td>
                    <select class="form-select js-unit-status" data-unit-id="${u.id}" style="height:32px;width:9rem;font-size:12px;">
                      <option value="VACANT" ${u.status === "VACANT" ? "selected" : ""}>VACANT</option>
                      <option value="OCCUPIED" ${u.status === "OCCUPIED" ? "selected" : ""}>OCCUPIED</option>
                      <option value="MAINTENANCE" ${u.status === "MAINTENANCE" ? "selected" : ""}>MAINTENANCE</option>
                      <option value="INACTIVE" ${u.status === "INACTIVE" ? "selected" : ""}>INACTIVE</option>
                    </select>
                  </td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;

    wrap.querySelectorAll(".js-unit-status").forEach((sel) => {
      sel.addEventListener("change", async (e) => {
        const unitId = sel.getAttribute("data-unit-id");
        const nextStatus = e.target.value;
        const errEl = document.getElementById("units-error");
        errEl.classList.add("hidden");
        try {
          const res = await apiPatch(`/api/units/${unitId}`, {
            status: nextStatus,
          });
          units = units.map((u) =>
            u.id === unitId ? { ...u, status: res.unit.status } : u
          );
          renderUnitsTable();
        } catch (err) {
          errEl.textContent =
            err instanceof ApiError ? err.message : "Failed to update status";
          errEl.classList.remove("hidden");
          renderUnitsTable();
        }
      });
    });
  }

  renderUnitsTable();

  document
    .getElementById("units-status-filter")
    .addEventListener("change", (e) => {
      statusFilter = e.target.value;
      renderUnitsTable();
    });

  document
    .getElementById("add-unit-form")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = document.getElementById("units-error");
      const btn = document.getElementById("add-unit-btn");
      errEl.classList.add("hidden");
      btn.disabled = true;
      btn.textContent = "Adding...";
      try {
        const res = await apiPost(`/api/properties/${property.id}/units`, {
          unitNumber: document.getElementById("unitNumber").value,
          floor: document.getElementById("floor").value,
          unitType: document.getElementById("unitType").value,
          defaultRent: Number(document.getElementById("defaultRent").value),
          defaultDeposit: Number(
            document.getElementById("defaultDeposit").value || 0
          ),
        });
        units = [...units, res.unit];
        document.getElementById("unitNumber").value = "";
        document.getElementById("defaultRent").value = "";
        document.getElementById("defaultDeposit").value = "";
        renderUnitsTable();
      } catch (err) {
        errEl.textContent =
          err instanceof ApiError ? err.message : "Failed to add unit";
        errEl.classList.remove("hidden");
      } finally {
        btn.disabled = false;
        btn.innerHTML = `<i data-lucide="plus" style="width:16px;height:16px;"></i>Add Unit`;
        initIcons();
      }
    });

  initIcons();
}

const pageType = document.body.getAttribute("data-page");
if (pageType === "properties-list") renderPropertiesList();
else if (pageType === "property-new") renderNewProperty();
else if (pageType === "property-detail") renderPropertyDetail();
else if (pageType === "property-units") renderPropertyUnits();
