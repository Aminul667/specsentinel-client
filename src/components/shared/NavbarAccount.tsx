"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks/useMe";
import { SIGN_IN_PATH, SIGN_UP_PATH } from "./navigation";
import { UserMenu } from "./UserMenu";

/** Desktop navbar's right side: Sign in / Sign up, or the signed-in user's menu. */
export function NavbarAccount() {
  const { data: user, isPending } = useMe();

  if (isPending) {
    // Same footprint as the buttons, so the navbar doesn't jump when it resolves
    return <div className="hidden h-8 w-40 animate-pulse rounded-lg bg-muted md:block" aria-hidden />;
  }

  if (user) {
    return (
      <div className="hidden md:block">
        <UserMenu user={user} />
      </div>
    );
  }

  return (
    <>
      <Button variant="ghost" size="sm" asChild className="hidden md:inline-flex">
        <Link href={SIGN_IN_PATH}>Sign in</Link>
      </Button>
      <Button size="sm" asChild className="hidden md:inline-flex">
        <Link href={SIGN_UP_PATH}>Sign up</Link>
      </Button>
    </>
  );
}
