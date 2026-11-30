import type { Metadata } from "next";

import { GuideView } from "@/features/guide/components/GuideView";

export const metadata: Metadata = {
  title: "Guide",
  description: "How to use SpecSentinel, step by step: projects, studies, specifications, review and programming.",
};

export default function GuidePage() {
  return <GuideView />;
}
