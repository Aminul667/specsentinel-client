import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const TONES = {
  neutral: "border-border bg-muted/40",
  info: "border-info/40 bg-info/10",
  warning: "border-warning/40 bg-warning/10",
  success: "border-success/40 bg-success/10",
} as const;

type NoticeProps = {
  tone: keyof typeof TONES;
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  /** Buttons on the right (below on narrow screens). */
  actions?: React.ReactNode;
};

/** A highlighted state of the page with what to do next, e.g. "Setup isn't finished" or "In review". */
export function Notice({ tone, icon: Icon, title, children, actions }: NoticeProps) {
  return (
    <div
      role="status"
      className={cn("flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3", TONES[tone])}
    >
      <div className="flex min-w-0 items-start gap-3">
        <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
        <div className="grid min-w-0 gap-0.5 text-sm">
          <p className="font-medium">{title}</p>
          {children && <div className="grid gap-1 text-muted-foreground">{children}</div>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
