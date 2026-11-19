import { z } from "zod";

import {
  AuthResetPasswordBody,
  AuthSignupBody,
  authSignupBodyPasswordMin,
} from "@/api/generated/zod/auth/auth.zod";

/** Backend rules for sign-up, plus a form-only "confirm password" check. */
export const registerFormSchema = AuthSignupBody.extend({
  name: AuthSignupBody.shape.name.trim(),
  confirmPassword: z.string().min(1, "Confirm your password"),
}).refine((values) => values.password === values.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export type RegisterFormValues = z.output<typeof registerFormSchema>;

/**
 * Backend rules for a new password (the token comes from the URL, not the form),
 * plus "confirm password".
 */
export const resetPasswordFormSchema = AuthResetPasswordBody.omit({ token: true })
  .extend({ confirmPassword: z.string().min(1, "Confirm your new password") })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormValues = z.output<typeof resetPasswordFormSchema>;

export const PASSWORD_MIN_LENGTH = authSignupBodyPasswordMin;
