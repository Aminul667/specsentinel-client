"use client";

import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function HeroActions() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button
        size="lg"
        onClick={() =>
          toast.info("Sign-up is coming next", {
            description: "The auth pages are the next step of the setup.",
          })
        }
      >
        Create a specification
        <ArrowRight aria-hidden />
      </Button>
      <Button size="lg" variant="outline" asChild>
        <a href="#features">See what it does</a>
      </Button>
    </div>
  );
}
