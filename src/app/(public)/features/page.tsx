import type { Metadata } from "next";

import { FeaturesView } from "@/features/overview/components/FeaturesView";

export const metadata: Metadata = {
  title: "Features",
  description:
    "What SpecSentinel does today, from writing a NONMEM dataset specification to review, approval, programming and export, and what's coming next.",
};

export default function FeaturesPage() {
  return <FeaturesView />;
}
