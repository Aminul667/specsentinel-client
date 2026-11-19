import type { Metadata } from "next";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Choose a new password",
};

export default function ResetPasswordPage() {
  // ResetPasswordForm reads ?token= from the URL, so it renders in the browser
  return (
    <Suspense fallback={<div className="h-96" aria-busy="true" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
