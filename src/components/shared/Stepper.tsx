import { Check } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export type StepState = "done" | "current" | "todo" | "soon";

export type Step = {
  id: string;
  label: string;
  /** One short line under the label (hidden on small screens). */
  hint?: string;
  state: StepState;
  /** Makes the step a link (e.g. back to a finished step). */
  href?: string;
};

/**
 * Progress through a multi-step flow: numbered circles joined by lines, a tick on
 * finished steps. On small screens: the circles plus "Step 2 of 3 · Source datasets".
 */
export function Stepper({ steps, className }: { steps: Step[]; className?: string }) {
  const currentIndex = steps.findIndex((step) => step.state === "current");
  const current = steps[currentIndex];

  return (
    <nav aria-label="Progress" className={cn("grid gap-3", className)}>
      <ol className="flex items-start">
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          const content = (
            <>
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-medium tabular-nums transition-colors",
                  step.state === "done" && "border-primary bg-primary text-primary-foreground",
                  step.state === "current" && "border-2 border-primary text-primary",
                  step.state === "todo" && "text-muted-foreground",
                  step.state === "soon" && "border-dashed text-muted-foreground",
                )}
              >
                {step.state === "done" ? <Check className="size-4" aria-hidden /> : index + 1}
              </span>
              <span className="hidden min-w-0 flex-col sm:flex">
                <span
                  className={cn(
                    "text-sm font-medium",
                    step.state === "current" ? "text-foreground" : "text-muted-foreground",
                    step.href && "group-hover:text-foreground",
                  )}
                >
                  {step.label}
                </span>
                {(step.hint || step.state === "soon") && (
                  <span className="text-xs text-muted-foreground">
                    {step.state === "soon" ? "Coming soon" : step.hint}
                  </span>
                )}
              </span>
              <span className="sr-only">
                {step.state === "done" ? " (done)" : step.state === "soon" ? " (coming soon)" : ""}
              </span>
            </>
          );

          return (
            <li key={step.id} className={cn("flex items-start", !last && "flex-1")}>
              {step.href && step.state !== "current" ? (
                <Link
                  href={step.href}
                  className="group flex items-start gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {content}
                </Link>
              ) : (
                <div className="flex items-start gap-3" aria-current={step.state === "current" ? "step" : undefined}>
                  {content}
                </div>
              )}
              {!last && (
                <span
                  aria-hidden
                  className={cn(
                    "mx-3 mt-4 h-px min-w-6 flex-1",
                    step.state === "done" ? "bg-primary" : "bg-border",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
      {current && (
        <p className="text-sm text-muted-foreground sm:hidden">
          Step {currentIndex + 1} of {steps.length} · <span className="font-medium text-foreground">{current.label}</span>
        </p>
      )}
    </nav>
  );
}
