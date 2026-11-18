import { z } from "zod";

import { AuthSignupBody, authSignupBodyPasswordMin } from "@/api/generated/zod/auth/auth.zod";

/** Backend rules for sign-up, plus a form-only "confirm password" check. */
export const registerFormSchema = AuthSignupBody.extend({
  name: AuthSignupBody.shape.name.trim(),
  confirmPassword: z.string().min(1, "Confirm your password"),
}).refine((values) => values.password === values.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export type RegisterFormValues = z.output<typeof registerFormSchema>;

export const PASSWORD_MIN_LENGTH = authSignupBodyPasswordMin;
