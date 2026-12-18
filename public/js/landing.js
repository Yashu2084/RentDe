import { initIcons } from "./format.js";

function initNavbar() {
  const header = document.getElementById("landing-header");
  const hamburger = document.getElementById("landing-hamburger");
  const mobileMenu = document.getElementById("mobile-nav-menu");

  if (header) {
    const onScroll = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  if (hamburger && mobileMenu) {
    const setOpen = (open) => {
      mobileMenu.classList.toggle("is-open", open);
      hamburger.setAttribute("aria-expanded", String(open));
      hamburger.setAttribute(
        "aria-label",
        open ? "Close navigation menu" : "Open navigation menu"
      );
      const iconMenu = hamburger.querySelector("[data-menu-icon]");
      const iconClose = hamburger.querySelector("[data-close-icon]");
      if (iconMenu && iconClose) {
        iconMenu.classList.toggle("hidden", open);
        iconClose.classList.toggle("hidden", !open);
      }
    };

    hamburger.addEventListener("click", () => {
      setOpen(!mobileMenu.classList.contains("is-open"));
    });

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mobileMenu.classList.contains("is-open")) {
        setOpen(false);
      }
    });
  }
}

function initReveals() {
  const nodes = document.querySelectorAll(".reveal");
  if (!nodes.length) return;

  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  if (prefersReduced || typeof IntersectionObserver === "undefined") {
    nodes.forEach((n) => n.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const delay = entry.target.getAttribute("data-delay");
          if (delay) {
            entry.target.style.transitionDelay = `${delay}ms`;
          }
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08, rootMargin: "0px 0px -32px 0px" }
  );

  nodes.forEach((n) => observer.observe(n));
}

function initShowcaseTabs() {
  const tabs = document.querySelectorAll("[data-showcase-tab]");
  const panels = document.querySelectorAll("[data-showcase-panel]");
  const captionEl = document.getElementById("showcase-caption");
  const tabPanelEl = document.getElementById("showcase-tabpanel");
  if (!tabs.length) return;

  const captions = {
    dashboard:
      "Track expected rent, collected payments, pending balances, and occupancy across your entire portfolio.",
    properties:
      "Organize residential and commercial properties with unit-level status, default rent, and occupancy ratios.",
    tenants:
      "View active, upcoming, and notice-period tenancies with contact numbers, deposits, and unit assignments.",
    collection:
      "Monitor monthly invoices across Paid, Partially Paid, and Overdue states with traceable payment receipts.",
    analytics:
      "Compare property-wise revenue and collection efficiency across billing months.",
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.getAttribute("data-showcase-tab");
      tabs.forEach((t) => {
        const active = t.getAttribute("data-showcase-tab") === target;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      panels.forEach((p) => {
        p.classList.toggle(
          "hidden",
          p.getAttribute("data-showcase-panel") !== target
        );
      });
      if (captionEl && captions[target]) {
        captionEl.textContent = captions[target];
      }
      if (tabPanelEl) {
        tabPanelEl.setAttribute("aria-labelledby", `showcase-tab-${target}`);
      }
    });
  });
}

function initFaqAccordion() {
  const items = document.querySelectorAll("[data-faq-item]");
  if (!items.length) return;

  items.forEach((item) => {
    const btn = item.querySelector(".faq-trigger");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const wasOpen = item.classList.contains("is-open");
      items.forEach((other) => {
        other.classList.remove("is-open");
        const otherBtn = other.querySelector(".faq-trigger");
        if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });
}

function initContactForm() {
  const form = document.getElementById("landing-contact-form");
  const successBox = document.getElementById("landing-contact-success");
  const resetBtn = document.getElementById("contact-send-another");
  const nameTarget = document.getElementById("contact-success-name");
  if (!form || !successBox) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("contact-name").value.trim();
    const email = document.getElementById("contact-email").value.trim();
    if (!name || !email) return;
    if (nameTarget) nameTarget.textContent = name;
    form.classList.add("hidden");
    successBox.classList.remove("hidden");
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      const msgEl = document.getElementById("contact-message");
      if (msgEl) msgEl.value = "";
      successBox.classList.add("hidden");
      form.classList.remove("hidden");
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initIcons();
  initNavbar();
  initReveals();
  initShowcaseTabs();
  initFaqAccordion();
  initContactForm();
  const yearEl = document.getElementById("footer-year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
});
