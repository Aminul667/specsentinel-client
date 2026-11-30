"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type SectionTocProps = {
  /** The list's name for screen readers ("Steps", "On this page"). */
  label: string;
  sections: { id: string; title: string }[];
};

/** A long page's sections, listed beside it: stays in view, and marks the section being read. */
export function SectionToc({ label, sections }: SectionTocProps) {
  const [current, setCurrent] = useState(sections[0]?.id);

  useEffect(() => {
    // The section whose top has passed the upper third of the screen is the one being read
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible[0]) setCurrent(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    for (const section of sections) {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav aria-label={label} className="lg:sticky lg:top-24">
      <ol className="grid gap-0.5 text-sm">
        {sections.map((section, index) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              aria-current={current === section.id ? "location" : undefined}
              className={cn(
                "flex gap-2 rounded-md px-2 py-1.5 text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                current === section.id && "bg-accent font-medium text-accent-foreground",
              )}
            >
              <span className="w-5 shrink-0 text-right tabular-nums">{index + 1}.</span>
              {section.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
