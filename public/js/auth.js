import { apiPost, ApiError } from "./api.js";
import { validateRegistrationFields } from "./validation.js";
import { initIcons } from "./format.js";

function initPasswordToggles() {
  document.querySelectorAll("[data-password-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-password-toggle");
      const input = document.getElementById(targetId);
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      const eye = btn.querySelector("[data-eye]");
      const eyeOff = btn.querySelector("[data-eye-off]");
      if (eye && eyeOff) {
        eye.classList.toggle("hidden", show);
        eyeOff.classList.toggle("hidden", !show);
      }
    });
  });
}

function showAlert(el, message, type = "error") {
  if (!el) return;
  el.textContent = message;
  el.className = `alert alert-${type}`;
  el.classList.remove("hidden");
}

function hideAlert(el) {
  if (!el) return;
  el.textContent = "";
  el.classList.add("hidden");
}

function setFieldError(field, message) {
  const input = document.getElementById(field);
  const errEl = document.getElementById(`err-${field}`);
  if (input) {
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }
  if (errEl) {
    errEl.textContent = message || "";
    errEl.classList.toggle("hidden", !message);
  }
}

function initLoginForm() {
  const form = document.getElementById("login-form");
  if (!form) return;

  const alertEl = document.getElementById("auth-alert");
  const submitBtn = document.getElementById("login-submit");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert(alertEl);
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;

    submitBtn.disabled = true;
    submitBtn.textContent = "Signing in...";
    try {
      await apiPost("/api/auth/login", { email, password }, { redirectOn401: false });
      window.location.href = "/dashboard";
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Network error while signing in.";
      showAlert(alertEl, msg, "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Sign In";
    }
  });
}

function initRegisterForm() {
  const form = document.getElementById("register-form");
  if (!form) return;

  const alertEl = document.getElementById("auth-alert");
  const submitBtn = document.getElementById("register-submit");
  const fields = [
    "name",
    "organizationName",
    "phone",
    "email",
    "password",
    "confirmPassword",
  ];

  fields.forEach((f) => {
    const el = document.getElementById(f);
    if (el) {
      el.addEventListener("input", () => setFieldError(f, ""));
    }
  });

  let submitting = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (submitting) return;
    hideAlert(alertEl);

    const values = {
      name: document.getElementById("name").value,
      organizationName: document.getElementById("organizationName").value,
      phone: document.getElementById("phone").value,
      email: document.getElementById("email").value,
      password: document.getElementById("password").value,
      confirmPassword: document.getElementById("confirmPassword").value,
    };

    const localErrors = validateRegistrationFields(values);
    fields.forEach((f) => setFieldError(f, localErrors[f] || ""));
    if (Object.keys(localErrors).length > 0) {
      showAlert(
        alertEl,
        Object.values(localErrors)[0] || "Please check the highlighted fields.",
        "error"
      );
      return;
    }

    submitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Creating account...";
    let succeeded = false;

    try {
      await apiPost(
        "/api/auth/register",
        {
          name: values.name.trim(),
          organizationName: values.organizationName.trim() || undefined,
          phone: values.phone.trim() || undefined,
          email: values.email.trim().toLowerCase(),
          password: values.password,
          confirmPassword: values.confirmPassword,
        },
        { redirectOn401: false }
      );
      succeeded = true;
      window.location.href = "/dashboard";
    } catch (err) {
      if (err instanceof ApiError) {
        const nextFieldErrors = { ...(err.fieldErrors || {}) };
        if (Array.isArray(err.data?.issues)) {
          for (const issue of err.data.issues) {
            const key = issue.path?.[0];
            if (typeof key === "string" && issue.message && !nextFieldErrors[key]) {
              nextFieldErrors[key] = issue.message;
            }
          }
        }
        if (err.status === 409) {
          nextFieldErrors.email =
            err.message || "An account with this email already exists.";
        }
        fields.forEach((f) => setFieldError(f, nextFieldErrors[f] || ""));
        showAlert(
          alertEl,
          err.status >= 500
            ? "Our server is temporarily unable to create your account. Please try again."
            : err.message || "Registration failed. Please check your details.",
          "error"
        );
      } else {
        showAlert(
          alertEl,
          "Network error while creating your workspace. Please retry.",
          "error"
        );
      }
    } finally {
      if (!succeeded) {
        submitting = false;
        submitBtn.disabled = false;
        submitBtn.textContent = "Create Account";
      }
    }
  });
}

function initForgotPasswordForm() {
  const form = document.getElementById("forgot-form");
  if (!form) return;

  const alertEl = document.getElementById("auth-alert");
  const submitBtn = document.getElementById("forgot-submit");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert(alertEl);
    const email = document.getElementById("email").value.trim().toLowerCase();

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";
    try {
      const data = await apiPost(
        "/api/auth/forgot-password",
        { email },
        { redirectOn401: false }
      );
      alertEl.className = "alert alert-success";
      alertEl.innerHTML = "";
      const p = document.createElement("p");
      p.textContent = data.message;
      alertEl.appendChild(p);
      if (data.devResetPath) {
        const a = document.createElement("a");
        a.href = data.devResetPath;
        a.textContent = "Open development reset link";
        a.style.cssText =
          "display:inline-block;margin-top:4px;font-weight:600;text-decoration:underline;";
        alertEl.appendChild(a);
      }
      alertEl.classList.remove("hidden");
    } catch (err) {
      showAlert(
        alertEl,
        err instanceof ApiError ? err.message : "Network error. Please retry.",
        "error"
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send Reset Link";
    }
  });
}

function initResetPasswordForm() {
  const form = document.getElementById("reset-form");
  if (!form) return;

  const alertEl = document.getElementById("auth-alert");
  const submitBtn = document.getElementById("reset-submit");
  const token = new URLSearchParams(window.location.search).get("token") || "";

  if (!token) {
    submitBtn.disabled = true;
    showAlert(alertEl, "Reset token is missing or invalid.", "error");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert(alertEl);
    const password = document.getElementById("password").value;
    const confirm = document.getElementById("confirm").value;

    if (password !== confirm) {
      showAlert(alertEl, "Passwords do not match.", "error");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Updating...";
    try {
      await apiPost(
        "/api/auth/reset-password",
        { token, password },
        { redirectOn401: false }
      );
      window.location.href = "/login";
    } catch (err) {
      showAlert(
        alertEl,
        err instanceof ApiError ? err.message : "Network error. Please retry.",
        "error"
      );
      submitBtn.disabled = false;
      submitBtn.textContent = "Update Password";
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initIcons();
  initPasswordToggles();
  initLoginForm();
  initRegisterForm();
  initForgotPasswordForm();
  initResetPasswordForm();
  const yearEl = document.getElementById("auth-year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
});
