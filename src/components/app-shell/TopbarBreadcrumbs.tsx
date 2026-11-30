"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { createContext, Fragment, useContext, useState } from "react";

import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type Crumb = {
  label: string;
  href?: string;
  /** The page's own look for its title (the last crumb), e.g. the dashboard's greeting. */
  className?: string;
  /** Words before the title's label, in the brand colour (the label keeps the text colour). */
  lead?: string;
};

// The page's trail, shown in the top bar. Two contexts: pages only set it (and don't
// re-render when it changes); the top bar only reads it.
const CrumbsContext = createContext<Crumb[] | null>(null);
const SetCrumbsContext = createContext<(crumbs: Crumb[] | null) => void>(() => {});

export function BreadcrumbsProvider({ children }: { children: React.ReactNode }) {
  const [crumbs, setCrumbs] = useState<Crumb[] | null>(null);
  return (
    <SetCrumbsContext.Provider value={setCrumbs}>
      <CrumbsContext.Provider value={crumbs}>{children}</CrumbsContext.Provider>
    </SetCrumbsContext.Provider>
  );
}

export const useSetCrumbs = () => useContext(SetCrumbsContext);
export const useCrumbs = () => useContext(CrumbsContext);

// More steps than this and the middle ones fold into "…" (below the widest screens)
const FOLD_AFTER = 3;
const LABEL = "block max-w-[14rem] truncate";

function CrumbLink({ crumb }: { crumb: Crumb }) {
  return crumb.href ? (
    <BreadcrumbLink asChild>
      <Link href={crumb.href} className={LABEL} title={crumb.label}>
        {crumb.label}
      </Link>
    </BreadcrumbLink>
  ) : (
    <span className={LABEL} title={crumb.label}>
      {crumb.label}
    </span>
  );
}

/** The trail in one line: every step, or the first, "…" (a menu of the rest) and the last two. */
function Trail({ crumbs, fold, className }: { crumbs: Crumb[]; fold: boolean; className?: string }) {
  const current = crumbs.at(-1);
  const folding = fold && crumbs.length > FOLD_AFTER;
  const before = crumbs.slice(0, -1);
  const shown = folding ? [before[0]!, ...before.slice(-1)] : before;
  const hidden = folding ? before.slice(1, -1) : [];

  return (
    <BreadcrumbList className={cn("flex-nowrap", className)}>
      {shown.map((crumb, index) => (
        <Fragment key={`${crumb.label}-${index}`}>
          <BreadcrumbItem className="min-w-0">
            <CrumbLink crumb={crumb} />
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {folding && index === 0 && hidden.length > 0 && (
            <>
              <BreadcrumbItem>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    className="flex items-center rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`Show ${hidden.length} more`}
                  >
                    <BreadcrumbEllipsis />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {hidden.map((crumb) => (
                      <DropdownMenuItem key={crumb.label} asChild disabled={!crumb.href}>
                        {crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : <span>{crumb.label}</span>}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </>
          )}
        </Fragment>
      ))}
      {current && (
        <BreadcrumbItem className="min-w-0">
          <BreadcrumbPage
            className={cn(LABEL, "font-medium", current.className)}
            title={current.lead ? `${current.lead} ${current.label}` : current.label}
          >
            {current.lead && <span className="text-primary">{current.lead} </span>}
            {current.label}
          </BreadcrumbPage>
        </BreadcrumbItem>
      )}
    </BreadcrumbList>
  );
}

/**
 * The current page's trail in the top bar: all of it on wide screens, the middle folded into
 * "…" on medium ones, and just a link back to the parent with the page's name on phones.
 */
export function TopbarBreadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  const current = crumbs.at(-1);
  const parent = crumbs.slice(0, -1).findLast((crumb) => crumb.href);
  return (
    <Breadcrumb className="min-w-0">
      {/* The page's name for the document outline (the trail itself is navigation) */}
      <h1 className="sr-only">{current?.label}</h1>
      <Trail crumbs={crumbs} fold={false} className="hidden xl:flex" />
      <Trail crumbs={crumbs} fold className="hidden md:flex xl:hidden" />
      <div className="flex min-w-0 items-center gap-2 text-sm md:hidden">
        {parent?.href && (
          <Link
            href={parent.href}
            className="flex shrink-0 items-center text-muted-foreground hover:text-foreground"
            aria-label={`Back to ${parent.label}`}
          >
            <ChevronLeft className="size-4" aria-hidden />
            <span className="max-w-[6rem] truncate">{parent.label}</span>
          </Link>
        )}
        <span className="truncate font-medium" aria-current="page">
          {current?.label}
        </span>
      </div>
    </Breadcrumb>
  );
}
