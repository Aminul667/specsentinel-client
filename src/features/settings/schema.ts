import { z } from "zod";

import {
  AuthChangePasswordBody,
  AuthSetPasswordBody,
  authSetPasswordBodyNewPasswordMin,
} from "@/api/generated/zod/auth/auth.zod";
import { usersUpdateMeBodyNameOneMax, usersUpdateMeBodyPhoneOneMax } from "@/api/generated/zod/users/users.zod";

/**
 * The backend allows partial updates (name optional); the form requires the name. The phone is
 * optional, with its country code (the server checks it's a real number).
 */
export const profileFormSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(usersUpdateMeBodyNameOneMax),
  phone: z
    .string()
    .trim()
    .max(usersUpdateMeBodyPhoneOneMax)
    .refine((phone) => phone === "" || /^\+[\d\s().-]{6,}$/.test(phone), {
      message: "Start with + and your country code, e.g. +880 1712 345678",
    }),
});

const passwordsMatch = {
  message: "Passwords do not match",
  path: ["confirmPassword"],
};

export const changePasswordFormSchema = AuthChangePasswordBody.extend({
  confirmPassword: z.string().min(1, "Confirm your new password"),
}).refine((values) => values.newPassword === values.confirmPassword, passwordsMatch);

export const setPasswordFormSchema = AuthSetPasswordBody.extend({
  confirmPassword: z.string().min(1, "Confirm your password"),
}).refine((values) => values.newPassword === values.confirmPassword, passwordsMatch);

export const NEW_PASSWORD_MIN_LENGTH = authSetPasswordBodyNewPasswordMin;
