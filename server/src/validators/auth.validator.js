const { z } = require("zod");

const emptyToUndefined = (val) => {
  if (val === null || val === undefined) return undefined;
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed === "" ? undefined : trimmed;
  }
  return val;
};

const registerSchema = z
  .object({
    name: z
      .string({
        required_error: "Full name is required",
        invalid_type_error: "Full name must be text",
      })
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name must be 100 characters or fewer"),
    email: z
      .string({
        required_error: "Email address is required",
        invalid_type_error: "Email address must be text",
      })
      .trim()
      .min(1, "Email address is required")
      .email("Enter a valid email address")
      .toLowerCase(),
    password: z
      .string({
        required_error: "Password is required",
        invalid_type_error: "Password must be text",
      })
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be 128 characters or fewer"),
    confirmPassword: z
      .string({
        required_error: "Please confirm your password",
        invalid_type_error: "Please confirm your password",
      })
      .min(1, "Please confirm your password"),
    organizationName: z.preprocess(
      emptyToUndefined,
      z
        .string({ invalid_type_error: "Workspace name must be text" })
        .min(2, "Workspace name must be at least 2 characters")
        .max(120, "Workspace name must be 120 characters or fewer")
        .optional()
    ),
    phone: z.preprocess(
      emptyToUndefined,
      z
        .string({ invalid_type_error: "Mobile number must be text" })
        .max(20, "Mobile number must be 20 characters or fewer")
        .optional()
    ),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(10, "Invalid reset token"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(128),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(20).optional().nullable(),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
};
