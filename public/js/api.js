export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.fieldErrors = data?.fieldErrors || {};
  }
}

export async function apiFetch(url, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    redirectOn401 = true,
  } = options;

  const isFormData = body instanceof FormData;
  const finalHeaders = { ...headers };
  if (body !== undefined && !isFormData && !finalHeaders["Content-Type"]) {
    finalHeaders["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    method,
    credentials: "same-origin",
    headers: finalHeaders,
    body:
      body === undefined
        ? undefined
        : isFormData
          ? body
          : JSON.stringify(body),
  });

  if (res.status === 401 && redirectOn401) {
    window.location.href = "/login";
    throw new ApiError("Authentication required", 401);
  }

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json().catch(() => null)
    : null;

  if (!res.ok) {
    throw new ApiError(
      data?.error || `Request failed (${res.status})`,
      res.status,
      data
    );
  }

  return data;
}

export function apiGet(url, options = {}) {
  return apiFetch(url, { ...options, method: "GET" });
}

export function apiPost(url, body, options = {}) {
  return apiFetch(url, { ...options, method: "POST", body });
}

export function apiPatch(url, body, options = {}) {
  return apiFetch(url, { ...options, method: "PATCH", body });
}

export function apiUpload(url, formData, options = {}) {
  return apiFetch(url, { ...options, method: "POST", body: formData });
}
