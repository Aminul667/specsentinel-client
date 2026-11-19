import { z } from "zod";

import {
  AuthChangePasswordBody,
  AuthSetPasswordBody,
  authSetPasswordBodyNewPasswordMin,
} from "@/api/generated/zod/auth/auth.zod";
import { usersUpdateMeBodyNameOneMax } from "@/api/generated/zod/users/users.zod";

/** The backend allows partial updates (name optional); the form requires it. */
export const profileFormSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(usersUpdateMeBodyNameOneMax),
});
export type ProfileFormValues = z.output<typeof profileFormSchema>;

const passwordsMatch = {
  message: "Passwords do not match",
  path: ["confirmPassword"],
};

export const changePasswordFormSchema = AuthChangePasswordBody.extend({
  confirmPassword: z.string().min(1, "Confirm your new password"),
}).refine((values) => values.newPassword === values.confirmPassword, passwordsMatch);
export type ChangePasswordFormValues = z.output<typeof changePasswordFormSchema>;

export const setPasswordFormSchema = AuthSetPasswordBody.extend({
  confirmPassword: z.string().min(1, "Confirm your password"),
}).refine((values) => values.newPassword === values.confirmPassword, passwordsMatch);
export type SetPasswordFormValues = z.output<typeof setPasswordFormSchema>;

export const NEW_PASSWORD_MIN_LENGTH = authSetPasswordBodyNewPasswordMin;
