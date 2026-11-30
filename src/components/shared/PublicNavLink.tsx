"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ComponentProps, Suspense } from "react";

import { cn } from "@/lib/utils";

type PublicNavLinkProps = ComponentProps<typeof Link> & { href: string };

/** A navbar link, bold on its own page (links to a part of a page, like /#features, never are). */
export function PublicNavLink(props: PublicNavLinkProps) {
  // Reading the URL needs a Suspense boundary; until then the link shows as not active
  return (
    <Suspense fallback={<Link {...props} />}>
      <ActiveLink {...props} />
    </Suspense>
  );
}

function ActiveLink({ href, className, ...props }: PublicNavLinkProps) {
  const active = usePathname() === href;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(className, active && "font-semibold text-primary hover:text-primary")}
      {...props}
    />
  );
}
