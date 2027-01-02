import { z } from "zod";

// Login validation
export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Username or email is required")
    .max(254, "Username or email is too long"),

  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Password is too long"),

  rememberMe: z.boolean().default(false),
});

// Change password validation
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required"),

    newPassword: z
      .string()
      .min(8, "New password must contain at least 8 characters")
      .max(128, "New password cannot exceed 128 characters"),

    confirmPassword: z
      .string()
      .min(1, "Please confirm your new password"),
  })
  .refine(
    (data) => data.newPassword === data.confirmPassword,
    {
      message: "New password and confirmation do not match",
      path: ["confirmPassword"],
    }
  )
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: "New password must be different from current password",
      path: ["newPassword"],
    }
  );

// Change Display Name
export const changeUsernameSchema = z.object({
  newUsername: z
    .string()
    .trim()
    .min(3, "Name must contain at least 3 characters.")
    .max(160, "Name cannot exceed 160 characters.")
    .regex(
      /^[\p{L}\p{M}\p{N} .'-]+$/u,
      "Name can only contain letters, numbers, spaces, dots, apostrophes and hyphens."
    ),
});
