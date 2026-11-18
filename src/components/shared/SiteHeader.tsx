import { ShieldCheck } from "lucide-react";
import Link from "next/link";

import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Button } from "@/components/ui/button";

/** Header for public pages. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="size-5 text-primary" aria-hidden />
          SpecSentinel
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/#features">Features</Link>
          </Button>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
