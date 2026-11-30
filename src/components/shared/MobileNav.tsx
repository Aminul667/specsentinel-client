"use client";

import { LogOut, Menu } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useLogout } from "@/features/auth/hooks/useLogout";
import { useMe } from "@/features/auth/hooks/useMe";
import { DEFAULT_AFTER_AUTH_PATH } from "@/lib/auth/redirect";
import { Logo } from "./Logo";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { PUBLIC_NAV_LINKS, SIGN_UP_PATH } from "./navigation";
import { PublicNavLink } from "./PublicNavLink";
import { ThemeToggle } from "./ThemeToggle";
import { UserAvatar } from "./UserAvatar";

/** The navbar's menu on small screens: links and account actions in a side panel. */
export function MobileNav() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Open menu" className="md:hidden">
          <Menu aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="gap-0">
        <SheetHeader className="border-b">
          <SheetTitle asChild>
            <div>
              <Logo />
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
        </SheetHeader>

        <nav aria-label="Mobile" className="grid gap-1 p-4">
          {PUBLIC_NAV_LINKS.map((link) => (
            <SheetClose asChild key={link.href}>
              <PublicNavLink
                href={link.href}
                className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
              >
                {link.label}
              </PublicNavLink>
            </SheetClose>
          ))}
        </nav>

        <div className="mt-auto grid gap-3 border-t p-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            Appearance
            <ThemeToggle />
          </div>
          <MobileAccount />
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MobileAccount() {
  const { data: user, isPending } = useMe();
  const logout = useLogout();

  if (isPending) {
    return <div className="h-20 animate-pulse rounded-lg bg-muted" aria-hidden />;
  }

  if (user) {
    return (
      <>
        <div className="flex items-center gap-3">
          <UserAvatar user={user} />
          <div className="grid min-w-0">
            <span className="truncate text-sm font-medium">{user.name}</span>
            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
          </div>
        </div>
        <SheetClose asChild>
          <Button asChild>
            <Link href={DEFAULT_AFTER_AUTH_PATH}>Dashboard</Link>
          </Button>
        </SheetClose>
        <SheetClose asChild>
          <Button variant="outline" onClick={() => logout.mutate()} disabled={logout.isPending}>
            <LogOut aria-hidden />
            Sign out
          </Button>
        </SheetClose>
      </>
    );
  }

  return (
    <>
      <SheetClose asChild>
        <Button variant="outline" asChild>
          <Link href={SIGN_IN_PATH}>Sign in</Link>
        </Button>
      </SheetClose>
      <SheetClose asChild>
        <Button asChild>
          <Link href={SIGN_UP_PATH}>Sign up</Link>
        </Button>
      </SheetClose>
    </>
  );
}
