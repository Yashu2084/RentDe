const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PIN_PATTERN = /^[1-9][0-9]{5}$/;

export function validateEmail(email) {
  return Boolean(email && EMAIL_PATTERN.test(email.trim()));
}

export function validatePinCode(pin) {
  return Boolean(pin && PIN_PATTERN.test(pin.trim()));
}

export function validateRegistrationFields({
  name,
  organizationName,
  phone,
  email,
  password,
  confirmPassword,
}) {
  const errors = {};
  const trimmedName = (name || "").trim();
  const trimmedOrg = (organizationName || "").trim();
  const trimmedPhone = (phone || "").trim();
  const trimmedEmail = (email || "").trim();

  if (trimmedName.length < 2) {
    errors.name = "Full name must be at least 2 characters.";
  } else if (trimmedName.length > 100) {
    errors.name = "Full name must be 100 characters or fewer.";
  }

  if (trimmedOrg.length > 0 && trimmedOrg.length < 2) {
    errors.organizationName = "Workspace name must be at least 2 characters.";
  } else if (trimmedOrg.length > 120) {
    errors.organizationName = "Workspace name must be 120 characters or fewer.";
  }

  if (trimmedPhone.length > 20) {
    errors.phone = "Mobile number must be 20 characters or fewer.";
  }

  if (!validateEmail(trimmedEmail)) {
    errors.email = "Enter a valid email address.";
  }

  if (!password || password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  } else if (password.length > 128) {
    errors.password = "Password must be 128 characters or fewer.";
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}
