import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";
import { MobileNav } from "./MobileNav";
import { NavbarAccount } from "./NavbarAccount";
import { PUBLIC_NAV_LINKS } from "./navigation";
import { PublicNavLink } from "./PublicNavLink";
import { ThemeToggle } from "./ThemeToggle";

/** Navbar for public pages. Collapses into a side menu below the md breakpoint. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {PUBLIC_NAV_LINKS.map((link) => (
            <Button key={link.href} variant="ghost" size="sm" asChild>
              <PublicNavLink href={link.href} className="text-muted-foreground hover:text-foreground">
                {link.label}
              </PublicNavLink>
            </Button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
          <NavbarAccount />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
