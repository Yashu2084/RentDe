import { apiGet, apiPost } from "./api.js";
import { escapeHtml, initIcons } from "./format.js";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "layout-dashboard" },
      { href: "/properties", label: "Properties", icon: "building-2" },
      { href: "/tenants", label: "Tenants", icon: "users" },
      { href: "/tenancies", label: "Tenancies", icon: "file-check-2" },
    ],
  },
  {
    label: "Billing & Ledger",
    items: [
      { href: "/rent", label: "Rent & Invoices", icon: "receipt-indian-rupee" },
      { href: "/payments", label: "Payments", icon: "wallet" },
      { href: "/rent-revisions", label: "Rent Revisions", icon: "trending-up" },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/notifications", label: "Notifications", icon: "bell" },
      { href: "/documents", label: "Documents", icon: "folder-closed" },
      { href: "/maintenance", label: "Maintenance", icon: "wrench" },
      { href: "/expenses", label: "Expenses", icon: "circle-dollar-sign" },
      { href: "/reports", label: "Reports", icon: "bar-chart-3" },
      { href: "/settings", label: "Settings", icon: "settings" },
    ],
  },
];

const MOBILE_BOTTOM_ITEMS = [
  { href: "/dashboard", label: "Home", icon: "layout-dashboard" },
  { href: "/properties", label: "Properties", icon: "building-2" },
  { href: "/tenants", label: "Tenants", icon: "users" },
  { href: "/rent", label: "Rent", icon: "receipt-indian-rupee" },
  { href: "/payments", label: "Payments", icon: "wallet" },
];

function isPathActive(currentPath, itemHref) {
  if (currentPath === itemHref) return true;
  if (itemHref !== "/dashboard" && currentPath.startsWith(`${itemHref}/`)) {
    return true;
  }
  return false;
}

function buildNavHtml(currentPath, unreadNotifications, collapsed = false) {
  return NAV_GROUPS.map((group) => {
    const linksHtml = group.items
      .map((item) => {
        const active = isPathActive(currentPath, item.href);
        const badge =
          !collapsed &&
          item.href === "/notifications" &&
          unreadNotifications > 0
            ? `<span class="badge badge-primary" style="background:var(--primary);color:#fff;border:none;border-radius:9999px;font-size:10px;padding:1px 6px;">${
                unreadNotifications > 99 ? "99+" : unreadNotifications
              }</span>`
            : "";

        return `
          <a href="${item.href}"
             class="sidebar-link ${active ? "is-active" : ""}"
             ${collapsed ? `title="${escapeHtml(item.label)}"` : ""}>
            <span class="sidebar-link-main">
              <i data-lucide="${item.icon}" style="width:16px;height:16px;color:${
                active ? "var(--primary)" : "var(--muted-fg)"
              };flex-shrink:0;"></i>
              ${collapsed ? "" : `<span>${escapeHtml(item.label)}</span>`}
            </span>
            ${badge}
          </a>`;
      })
      .join("");

    return `
      <div>
        ${
          collapsed
            ? ""
            : `<p class="sidebar-group-label">${escapeHtml(group.label)}</p>`
        }
        <div class="sidebar-group-links">${linksHtml}</div>
      </div>`;
  }).join("");
}

export async function initAppShell({ activePath } = {}) {
  const currentPath = activePath || window.location.pathname;
  const auth = await apiGet("/api/auth/me", { redirectOn401: true });
  const { user, organization, unreadNotifications = 0 } = auth;

  const shellRoot = document.getElementById("app-shell");
  if (!shellRoot) return auth;

  const pageBody = document.getElementById("page-content");
  const initialNodes = pageBody ? Array.from(pageBody.childNodes) : [];

  shellRoot.className = "app-shell";
  shellRoot.innerHTML = `
    <aside class="app-sidebar" id="desktop-sidebar">
      <div class="sidebar-brand-row">
        <a href="/dashboard" aria-label="RentFlow Home" class="logo-link">
          <img id="sidebar-logo-img" src="/images/rentde-logo.png" alt="RentFlow" class="logo-img logo-sidebar" />
        </a>
        ${
          organization.isDemo
            ? `<span id="sidebar-demo-badge" class="badge badge-warning" style="font-size:10px;">DEMO</span>`
            : ""
        }
      </div>

      <div class="sidebar-workspace-row">
        <div id="sidebar-workspace-meta" style="min-width:0;padding-right:0.5rem;">
          <p style="font-size:11px;font-weight:500;color:var(--muted-fg);">Workspace</p>
          <p class="truncate" style="font-size:12px;font-weight:600;color:var(--foreground);">${escapeHtml(
            organization.name
          )}</p>
        </div>
        <button type="button" id="sidebar-collapse-btn" aria-label="Collapse sidebar" title="Collapse sidebar"
          style="border:none;background:transparent;padding:6px;border-radius:6px;color:var(--muted-fg);">
          <i data-lucide="panel-left-close" id="collapse-icon" style="width:16px;height:16px;"></i>
        </button>
      </div>

      <nav class="sidebar-nav" id="desktop-sidebar-nav" aria-label="Sidebar navigation">
        ${buildNavHtml(currentPath, unreadNotifications, false)}
      </nav>

      <div class="sidebar-footer">
        <div class="sidebar-user-box" id="sidebar-user-expanded">
          <div style="min-width:0;">
            <p class="truncate" style="font-size:12px;font-weight:600;color:var(--foreground);">${escapeHtml(
              user.name
            )}</p>
            <p class="truncate" style="font-size:11px;color:var(--muted-fg);">${escapeHtml(
              user.email
            )}</p>
          </div>
          <button type="button" class="js-logout-btn" title="Sign out" aria-label="Sign out"
            style="border:none;background:transparent;padding:6px;border-radius:4px;color:var(--muted-fg);">
            <i data-lucide="log-out" style="width:16px;height:16px;"></i>
          </button>
        </div>
        <button type="button" class="js-logout-btn hidden" id="sidebar-user-collapsed" title="Sign out" aria-label="Sign out"
          style="width:100%;display:flex;align-items:center;justify-content:center;border:none;background:var(--surface-muted);padding:8px;border-radius:6px;color:var(--muted-fg);">
          <i data-lucide="log-out" style="width:16px;height:16px;"></i>
        </button>
      </div>
    </aside>

    <div id="mobile-drawer" class="mobile-drawer-backdrop hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
      <aside class="mobile-drawer-panel">
        <div class="sidebar-brand-row">
          <a href="/dashboard" aria-label="RentFlow Home" class="logo-link">
            <img src="/images/rentde-logo.png" alt="RentFlow" class="logo-img logo-sidebar" />
          </a>
          <button type="button" id="mobile-drawer-close" aria-label="Close navigation menu"
            style="border:none;background:transparent;padding:6px;border-radius:6px;color:var(--muted-fg);">
            <i data-lucide="x" style="width:20px;height:20px;"></i>
          </button>
        </div>
        <nav class="sidebar-nav" aria-label="Mobile navigation">
          ${buildNavHtml(currentPath, unreadNotifications, false)}
        </nav>
        <div class="sidebar-footer">
          <div style="margin-bottom:0.625rem;padding:0 0.25rem;">
            <p class="truncate" style="font-size:12px;font-weight:600;color:var(--foreground);">${escapeHtml(
              user.name
            )}</p>
            <p class="truncate" style="font-size:11px;color:var(--muted-fg);">${escapeHtml(
              user.email
            )}</p>
          </div>
          <button type="button" class="btn btn-outline btn-md w-full js-logout-btn">
            <i data-lucide="log-out" style="width:16px;height:16px;"></i>
            Sign out
          </button>
        </div>
      </aside>
    </div>

    <div class="app-main-wrap">
      <header class="app-topbar">
        <div class="app-topbar-inner">
          <div class="topbar-left">
            <button type="button" id="mobile-drawer-open" aria-label="Open menu"
              class="mobile-only-flex icon-square-btn" style="border:none;">
              <i data-lucide="menu" style="width:20px;height:20px;"></i>
            </button>

            <a href="/dashboard" aria-label="RentFlow Home" class="logo-link mobile-only-flex">
              <img src="/images/rentde-logo.png" alt="RentFlow" class="logo-img logo-mobile-header" />
            </a>

            <form id="desktop-search-form" class="topbar-search-desktop">
              <i data-lucide="search" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);width:16px;height:16px;color:var(--muted-fg);pointer-events:none;"></i>
              <input type="search" id="desktop-search-input" class="topbar-search-input"
                placeholder="Search properties, units, tenants, receipts..." />
            </form>
          </div>

          <div class="topbar-right">
            <button type="button" id="mobile-search-toggle" aria-label="Toggle search" class="icon-square-btn sm-hidden">
              <i data-lucide="search" style="width:16px;height:16px;"></i>
            </button>

            <a href="/payments/new" class="btn btn-primary btn-sm hidden sm-inline-flex">
              <i data-lucide="plus" style="width:14px;height:14px;"></i>
              Record Payment
            </a>

            <a href="/notifications" aria-label="Notifications" class="icon-square-btn">
              <i data-lucide="bell" style="width:16px;height:16px;"></i>
              ${
                unreadNotifications > 0
                  ? `<span style="position:absolute;right:-4px;top:-4px;display:flex;height:16px;min-width:16px;align-items:center;justify-content:center;border-radius:9999px;background:var(--primary);padding:0 4px;font-size:10px;font-weight:600;color:#fff;">${
                      unreadNotifications > 9 ? "9+" : unreadNotifications
                    }</span>`
                  : ""
              }
            </a>
          </div>
        </div>

        <form id="mobile-search-form" class="hidden sm-hidden" style="border-top:1px solid var(--border);background:var(--surface);padding:0.625rem 0.75rem;">
          <div style="position:relative;">
            <i data-lucide="search" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);width:16px;height:16px;color:var(--muted-fg);pointer-events:none;"></i>
            <input type="search" id="mobile-search-input" class="topbar-search-input" placeholder="Search properties, units, tenants..." />
          </div>
        </form>
      </header>

      <main class="app-content">
        <div class="app-content-inner" id="app-content-mount"></div>
      </main>
    </div>

    <nav class="mobile-bottom-nav" aria-label="Mobile quick navigation">
      ${MOBILE_BOTTOM_ITEMS.map((item) => {
        const active = isPathActive(currentPath, item.href);
        return `
          <a href="${item.href}" class="mobile-bottom-link ${active ? "is-active" : ""}">
            <i data-lucide="${item.icon}" style="width:16px;height:16px;"></i>
            <span>${escapeHtml(item.label)}</span>
          </a>`;
      }).join("")}
    </nav>
  `;

  const mount = document.getElementById("app-content-mount");
  if (mount && initialNodes.length) {
    initialNodes.forEach((n) => mount.appendChild(n));
    mount.classList.remove("hidden");
  }

  // Wire sidebar collapse
  let collapsed = false;
  const collapseBtn = document.getElementById("sidebar-collapse-btn");
  const desktopNav = document.getElementById("desktop-sidebar-nav");
  const logoImg = document.getElementById("sidebar-logo-img");
  const demoBadge = document.getElementById("sidebar-demo-badge");
  const wsMeta = document.getElementById("sidebar-workspace-meta");
  const userExp = document.getElementById("sidebar-user-expanded");
  const userCol = document.getElementById("sidebar-user-collapsed");

  if (collapseBtn) {
    collapseBtn.addEventListener("click", () => {
      collapsed = !collapsed;
      shellRoot.classList.toggle("is-collapsed", collapsed);
      collapseBtn.setAttribute(
        "aria-label",
        collapsed ? "Expand sidebar" : "Collapse sidebar"
      );
      collapseBtn.setAttribute(
        "title",
        collapsed ? "Expand sidebar" : "Collapse sidebar"
      );
      if (logoImg) {
        logoImg.src = collapsed
          ? "/images/rentde-icon.png"
          : "/images/rentde-logo.png";
        logoImg.className = collapsed
          ? "logo-img logo-sidebar-icon"
          : "logo-img logo-sidebar";
      }
      if (demoBadge) demoBadge.classList.toggle("hidden", collapsed);
      if (wsMeta) wsMeta.classList.toggle("hidden", collapsed);
      if (userExp) userExp.classList.toggle("hidden", collapsed);
      if (userCol) userCol.classList.toggle("hidden", !collapsed);
      if (desktopNav) {
        desktopNav.innerHTML = buildNavHtml(
          currentPath,
          unreadNotifications,
          collapsed
        );
      }
      const colIcon = document.getElementById("collapse-icon");
      if (colIcon) {
        colIcon.setAttribute(
          "data-lucide",
          collapsed ? "panel-left-open" : "panel-left-close"
        );
      }
      initIcons();
    });
  }

  // Mobile drawer
  const drawer = document.getElementById("mobile-drawer");
  const openDrawerBtn = document.getElementById("mobile-drawer-open");
  const closeDrawerBtn = document.getElementById("mobile-drawer-close");
  if (drawer && openDrawerBtn && closeDrawerBtn) {
    openDrawerBtn.addEventListener("click", () =>
      drawer.classList.remove("hidden")
    );
    closeDrawerBtn.addEventListener("click", () =>
      drawer.classList.add("hidden")
    );
    drawer.addEventListener("click", (e) => {
      if (e.target === drawer) drawer.classList.add("hidden");
    });
  }

  // Mobile search toggle
  const mobileSearchBtn = document.getElementById("mobile-search-toggle");
  const mobileSearchForm = document.getElementById("mobile-search-form");
  const mobileSearchInput = document.getElementById("mobile-search-input");
  if (mobileSearchBtn && mobileSearchForm) {
    mobileSearchBtn.addEventListener("click", () => {
      const opening = mobileSearchForm.classList.toggle("hidden") === false;
      if (opening && mobileSearchInput) mobileSearchInput.focus();
    });
  }

  // Global search forms
  const currentQ = new URLSearchParams(window.location.search).get("q") || "";
  const desktopSearchInput = document.getElementById("desktop-search-input");
  if (desktopSearchInput && currentQ) desktopSearchInput.value = currentQ;
  if (mobileSearchInput && currentQ) mobileSearchInput.value = currentQ;

  const wireSearch = (formId, inputId) => {
    const f = document.getElementById(formId);
    const inp = document.getElementById(inputId);
    if (!f || !inp) return;
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = inp.value.trim();
      if (!q) return;
      window.location.href = `/dashboard?q=${encodeURIComponent(q)}`;
    });
  };
  wireSearch("desktop-search-form", "desktop-search-input");
  wireSearch("mobile-search-form", "mobile-search-input");

  // Logout handlers
  shellRoot.querySelectorAll(".js-logout-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      try {
        await apiPost("/api/auth/logout", {}, { redirectOn401: false });
      } finally {
        window.location.href = "/login";
      }
    });
  });

  initIcons();
  return auth;
}
