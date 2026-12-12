import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { GetStartedPanel } from "@/components/marketing/GetStartedPanel";
import { IconCardGrid } from "@/components/shared/IconCard";
import { PageIntro } from "@/components/shared/PageIntro";
import { PageSection } from "@/components/shared/PageSection";
import { Screenshot } from "@/components/shared/Screenshot";
import { SectionToc } from "@/components/shared/SectionToc";
import { Badge } from "@/components/ui/badge";
import { FEATURE_GROUPS, type FeatureGroup, UPCOMING, type UpcomingTier } from "../content";

const UPCOMING_ID = "upcoming";

/** The icons' tint per tier of what's coming: surer plans stand out more. */
const TIER_TINTS: Record<string, string> = {
  ai: "bg-primary/10 text-primary",
  next: "bg-primary/10 text-primary",
  planned: "bg-secondary text-secondary-foreground",
  exploring: "bg-muted text-muted-foreground",
};

/** /features: what SpecSentinel does today, in the order of the work, and what's coming. */
export function FeaturesView() {
  const sections = [
    ...FEATURE_GROUPS.map(({ id, title }) => ({ id, title })),
    { id: UPCOMING_ID, title: "Coming next" },
  ];
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-10 px-4 pt-12 pb-24">
      <PageIntro badge="Features" title="From the first draft to the programmers' workspace">
        Everything a NONMEM dataset specification goes through, in one place: written as a structured table, discussed
        where it matters, reviewed and approved, then programmed from the approved version.
      </PageIntro>

      <div className="grid items-start gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <SectionToc label="On this page" sections={sections} />
        <div className="grid gap-20">
          {FEATURE_GROUPS.map((group) => (
            <GroupSection key={group.id} group={group} />
          ))}
          <PageSection
            id={UPCOMING_ID}
            title="Coming next"
            intro="Where SpecSentinel is going. Plans can change as we learn how teams use it."
          >
            <div className="grid gap-10">
              {UPCOMING.map((tier) => (
                <TierBlock key={tier.id} tier={tier} />
              ))}
            </div>
          </PageSection>
          <GetStartedPanel
            title="Try it on your next specification"
            text="Create an account, set up a project and write your first specification. The guide shows every step."
          />
        </div>
      </div>
    </main>
  );
}

function GroupSection({ group }: { group: FeatureGroup }) {
  return (
    <PageSection id={group.id} title={group.title} intro={group.intro}>
      <Screenshot shot={group.shot.name} alt={group.shot.alt} caption={group.shot.caption} />
      <IconCardGrid items={group.items} tint="bg-primary/10 text-primary" />
      <Link
        href={`/guide#${group.guide}`}
        className="inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        See how in the guide
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </PageSection>
  );
}

function TierBlock({ tier }: { tier: UpcomingTier }) {
  return (
    <div className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          {tier.title}
          <Badge variant="secondary">{tier.badge}</Badge>
        </h3>
        <p className="text-sm text-muted-foreground">{tier.text}</p>
      </div>
      <IconCardGrid items={tier.items} tint={TIER_TINTS[tier.id] ?? "bg-muted text-muted-foreground"} />
    </div>
  );
}
