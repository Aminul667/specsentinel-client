import type { SpecSummary } from "@/api/generated/models";

/**
 * Breadcrumbs down to a specification's study, then whatever follows: the version's full name
 * (spec-1001-v2), then e.g. "Compare". The specification itself has no page.
 */
export function specCrumbs(spec: SpecSummary, ...rest: { label: string; href?: string }[]) {
  return [
    { label: "Projects", href: "/projects" },
    { label: spec.project.code, href: `/projects/${spec.project.id}` },
    { label: spec.study.number, href: `/studies/${spec.study.id}` },
    ...rest,
  ];
}
