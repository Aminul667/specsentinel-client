import { Download, FileSpreadsheet, Users } from "lucide-react";

import { HeroActions } from "@/components/marketing/HeroActions";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  {
    icon: FileSpreadsheet,
    title: "Start from templates",
    description:
      "Begin with a PopPK template built on CDISC ADaM popPK names, then add the variables your study needs.",
  },
  {
    icon: Users,
    title: "Review together",
    description: "Invite scientists and programmers to review, comment on and approve each version of a spec.",
  },
  {
    icon: Download,
    title: "Export for programmers",
    description: "Hand over a Word document, an Excel mapping sheet and the NONMEM $INPUT line from one source.",
  },
];

/**
 * The public introduction: the hero, then the features. `children` go under the hero's buttons
 * (the development page puts its API status and links there).
 */
export function HomeIntro({ children }: { children?: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col">
      <section className="flex flex-col items-center gap-8 px-4 pt-20 pb-16 text-center">
        <Badge variant="secondary">NONMEM dataset specifications</Badge>
        <div className="flex max-w-2xl flex-col gap-4">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">SpecSentinel</h1>
          <p className="text-lg text-pretty text-muted-foreground">
            Write, review and share dataset specifications for pharmacometric analyses, so everyone builds the NONMEM
            dataset from the same source of truth.
          </p>
        </div>
        <HeroActions />
        {children}
      </section>

      <section id="features" className="mx-auto grid w-full max-w-5xl gap-4 px-4 pb-24 sm:grid-cols-3">
        {features.map(({ icon: Icon, title, description }) => (
          <Card key={title}>
            <CardHeader>
              <Icon className="mb-2 size-6 text-primary" aria-hidden />
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>
    </main>
  );
}
