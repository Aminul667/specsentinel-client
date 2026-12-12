import { ArrowRight, ShieldCheck, Table2, Users } from "lucide-react";
import Link from "next/link";

import { HeroActions } from "@/components/marketing/HeroActions";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  {
    icon: Table2,
    title: "Structured specifications",
    description: "Write each specification as a table with typed columns and lists linked to the source datasets.",
  },
  {
    icon: Users,
    title: "Review together",
    description: "Comment on cells and rows, send a version for review, and approve it or ask for changes.",
  },
  {
    icon: ShieldCheck,
    title: "Program from the approved version",
    description: "Approved versions are locked; programmers track their rows from them and export to Excel, Word or PDF.",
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

      <section id="features" className="mx-auto grid w-full max-w-5xl justify-items-center gap-6 px-4 pb-24">
        <div className="grid w-full gap-4 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <Card key={title}>
              <CardHeader>
                <Icon className="mb-2 size-6 text-primary" aria-hidden />
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
        <Link
          href="/features"
          className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          See all features, and what&apos;s coming
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </section>
    </main>
  );
}
