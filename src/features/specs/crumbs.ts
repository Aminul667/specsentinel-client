import type { SpecSummary } from "@/api/generated/models";

/** Breadcrumbs down to a specification, then whatever follows (e.g. its version). */
export function specCrumbs(spec: SpecSummary, ...rest: { label: string; href?: string }[]) {
  return [
    { label: "Projects", href: "/projects" },
    { label: spec.project.code, href: `/projects/${spec.project.id}` },
    { label: spec.study.number, href: `/studies/${spec.study.id}` },
    { label: spec.identifier, href: `/specs/${spec.id}` },
    ...rest,
  ];
}
