import type { Metadata } from "next";
import { Suspense } from "react";

import { VerifyEmail, VerifyEmailPending } from "@/features/auth/components/VerifyEmail";

export const metadata: Metadata = {
  title: "Verify your email",
};

export default function VerifyEmailPage() {
  // VerifyEmail reads ?token= from the URL, so it renders in the browser
  return (
    <Suspense fallback={<VerifyEmailPending />}>
      <VerifyEmail />
    </Suspense>
  );
}
