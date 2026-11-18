import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "@/features/auth/components/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  // LoginForm reads ?next= and ?error= from the URL, so it renders in the browser
  return (
    <Suspense fallback={<div className="h-[34rem]" aria-busy="true" />}>
      <LoginForm />
    </Suspense>
  );
}
