import type { Metadata } from "next";

import { WhyView } from "@/features/why/components/WhyView";

export const metadata: Metadata = {
  title: "Why SpecSentinel",
  description:
    "Why NONMEM dataset specifications need one structured, reviewed and approved source of truth, and how SpecSentinel provides it.",
};

export default function WhyPage() {
  return <WhyView />;
}
