type PageSectionProps = { id: string; title: string; intro: React.ReactNode; children: React.ReactNode };

/** A section of a long public page (Why SpecSentinel, Features): an anchor, its h2 and a lead line. */
export function PageSection({ id, title, intro, children }: PageSectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid scroll-mt-24 gap-6">
      <div className="grid gap-2">
        <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-tight text-balance">
          {title}
        </h2>
        <p className="max-w-prose text-pretty text-muted-foreground">{intro}</p>
      </div>
      {children}
    </section>
  );
}
