import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

type GetStartedPanelProps = { title: string; text: string };

/** The closing call to action of a public page: sign up, or read the guide. */
export function GetStartedPanel({ title, text }: GetStartedPanelProps) {
  return (
    <section
      aria-labelledby="get-started-title"
      className="grid justify-items-start gap-4 rounded-2xl border bg-accent/40 p-6 sm:p-8"
    >
      <h2 id="get-started-title" className="text-2xl font-semibold tracking-tight text-balance">
        {title}
      </h2>
      <p className="max-w-prose text-pretty text-muted-foreground">{text}</p>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" asChild>
          <Link href="/register">
            Create a specification
            <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/guide">Read the guide</Link>
        </Button>
      </div>
    </section>
  );
}
