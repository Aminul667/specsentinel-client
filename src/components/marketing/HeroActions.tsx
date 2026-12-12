import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export function HeroActions() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button size="lg" asChild>
        <Link href="/register">
          Create a specification
          <ArrowRight aria-hidden />
        </Link>
      </Button>
      <Button size="lg" variant="outline" asChild>
        <Link href="/features">See what it does</Link>
      </Button>
    </div>
  );
}
