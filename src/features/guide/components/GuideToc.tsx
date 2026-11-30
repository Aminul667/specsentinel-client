"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type GuideTocProps = { steps: { id: string; title: string }[] };

/** The steps' list beside the guide: stays in view, and marks the step being read. */
export function GuideToc({ steps }: GuideTocProps) {
  const [current, setCurrent] = useState(steps[0]?.id);

  useEffect(() => {
    // The step whose top has passed the upper third of the screen is the one being read
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible[0]) setCurrent(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    for (const step of steps) {
      const element = document.getElementById(step.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [steps]);

  return (
    <nav aria-label="Steps" className="lg:sticky lg:top-24">
      <ol className="grid gap-0.5 text-sm">
        {steps.map((step, index) => (
          <li key={step.id}>
            <a
              href={`#${step.id}`}
              aria-current={current === step.id ? "location" : undefined}
              className={cn(
                "flex gap-2 rounded-md px-2 py-1.5 text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                current === step.id && "bg-accent font-medium text-accent-foreground",
              )}
            >
              <span className="w-5 shrink-0 text-right tabular-nums">{index + 1}.</span>
              {step.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
