import type { Metadata } from "next";
import { Suspense } from "react";

import { RegisterForm } from "@/features/auth/components/RegisterForm";

export const metadata: Metadata = {
  title: "Create your account",
};

export default function RegisterPage() {
  // RegisterForm reads ?next= from the URL, so it renders in the browser
  return (
    <Suspense fallback={<div className="h-[38rem]" aria-busy="true" />}>
      <RegisterForm />
    </Suspense>
  );
}
