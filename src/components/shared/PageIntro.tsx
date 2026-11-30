import { Badge } from "@/components/ui/badge";

type PageIntroProps = { badge: string; title: string; children: React.ReactNode };

/** The top of a long public page (the guide, Why SpecSentinel): a badge, the h1 and a lead paragraph. */
export function PageIntro({ badge, title, children }: PageIntroProps) {
  return (
    <header className="grid max-w-2xl gap-3">
      <Badge variant="secondary" className="w-fit">
        {badge}
      </Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
      <p className="text-lg text-pretty text-muted-foreground">{children}</p>
    </header>
  );
}
