import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ApiStatusCard } from "@/components/marketing/ApiStatusCard";
import { DevLinksCard } from "@/components/marketing/DevLinksCard";
import { HomeIntro } from "@/components/marketing/HomeIntro";
import { env } from "@/env";

export const metadata: Metadata = {
  title: "Development",
  robots: { index: false, follow: false },
};

/**
 * /dev: the home page with the API's status and the development links (API docs, OpenAPI,
 * health, Mailpit…). Only while running in development: in a production build it's a 404.
 */
export default function DevPage() {
  if (env.NODE_ENV !== "development") notFound();
  return (
    <HomeIntro>
      <ApiStatusCard />
      <DevLinksCard />
    </HomeIntro>
  );
}
