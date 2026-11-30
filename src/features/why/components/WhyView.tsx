import { ArrowRight, CircleAlert, CircleCheck, FileSpreadsheet, Quote } from "lucide-react";
import Link from "next/link";

import { PageIntro } from "@/components/shared/PageIntro";
import { SectionToc } from "@/components/shared/SectionToc";
import { IconSquare } from "@/components/shared/StatTile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CHANGE_QUESTIONS,
  CONSEQUENCES,
  FILE_COPIES,
  HELPS,
  type Point,
  REUSE_STEPS,
  SPEC_DEFINES,
  TEAM_QUESTIONS,
  TIME_EXAMPLE,
  TWO_LAYOUTS,
  UNCHECKED,
  WHY_SECTIONS,
  type WhySectionId,
} from "../content";

/** /why: why dataset specifications need a controlled, shared home, and how SpecSentinel gives them one. */
export function WhyView() {
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-10 px-4 pt-12 pb-24">
      <PageIntro badge="Why SpecSentinel" title="A specification only works when everyone follows the same one">
        A NONMEM dataset is only as good as the rules it was built from. SpecSentinel keeps those rules in one place,
        structured, reviewed and approved, so the author, the programmers, the QC reviewer and the pharmacometrician all
        work from the same version.
      </PageIntro>

      <div className="grid items-start gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <SectionToc label="On this page" sections={WHY_SECTIONS.map(({ id, title }) => ({ id, title }))} />
        <div className="grid gap-20">
          <SourceOfTruth />
          <WhatGoesWrong />
          <WordAndExcel />
          <HowItHelps />
          <Research />
          <GetStarted />
        </div>
      </div>
    </main>
  );
}

/** A numbered section of the page, with its title from WHY_SECTIONS. */
function Section({ id, intro, children }: { id: WhySectionId; intro: React.ReactNode; children: React.ReactNode }) {
  const title = WHY_SECTIONS.find((section) => section.id === id)?.title;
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

/** Points as a grid of small cards: a tinted icon, a title and a sentence. */
function PointGrid({ points, tint }: { points: Point[]; tint: string }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {points.map(({ icon, title, text }) => (
        <li key={title} className="flex gap-3 rounded-xl border bg-card p-4 shadow-xs">
          <IconSquare icon={icon} tint={tint} />
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className="text-sm text-pretty text-muted-foreground">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A titled card for one challenge of the file-based way of working. */
function Challenge({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <article className="grid content-start gap-3 rounded-xl border bg-card p-5 shadow-xs">
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm text-pretty text-muted-foreground">{text}</p>
      {children}
    </article>
  );
}

/** A short plain list inside a challenge card. */
function BulletList({ items, ordered = false }: { items: string[]; ordered?: boolean }) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className={`grid gap-1 pl-5 text-sm ${ordered ? "list-decimal" : "list-disc"} marker:text-muted-foreground`}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </List>
  );
}

const cell = "border-b px-3 py-2 text-left";

function SourceOfTruth() {
  return (
    <Section
      id="source-of-truth"
      intro="A specification is the contract between the people who define a dataset and the people who build and check it. It works only as the single agreed source of truth."
    >
      <figure className="grid gap-4 rounded-xl border bg-card p-5 shadow-xs">
        <div className="flex gap-3">
          <Quote className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <p className="font-medium">
            The specification says: <span className="text-primary">{TIME_EXAMPLE.rule}</span>
          </p>
        </div>
        <p className="max-w-prose text-sm text-pretty text-muted-foreground">
          One programmer counts from the first dose. Another counts from the first recorded observation. Both write valid
          code, and both datasets pass basic structural checks, but the <span className="font-mono">TIME</span> column
          now means two different things.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-md text-sm tabular-nums">
            <caption className="sr-only">TIME in hours, as each programmer derived it</caption>
            <thead className="text-muted-foreground">
              <tr>
                <th className={cell}>Record</th>
                <th className={cell}>Clock</th>
                <th className={cell}>
                  <span className="inline-flex items-center gap-1.5">
                    <CircleCheck className="size-4 text-success-foreground" aria-hidden />
                    <span>
                      <span className="font-mono">TIME</span> from first dose
                    </span>
                  </span>
                </th>
                <th className={cell}>
                  <span className="inline-flex items-center gap-1.5">
                    <CircleAlert className="size-4 text-destructive" aria-hidden />
                    <span>
                      <span className="font-mono">TIME</span> from first observation
                    </span>
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {TIME_EXAMPLE.rows.map((row) => (
                <tr key={row.record}>
                  <td className={cell}>{row.record}</td>
                  <td className={cell}>{row.clock}</td>
                  <td className={`${cell} font-mono`}>{row.fromDose}</td>
                  <td className={`${cell} font-mono text-destructive`}>{row.fromObservation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <figcaption className="text-sm text-muted-foreground">
          Every value differs by an hour. Nothing fails, yet the team can no longer compare, merge, review or reproduce
          these datasets without first finding out why.
        </figcaption>
      </figure>

      <div className="grid gap-3">
        <h3 className="font-semibold">So for every variable, the specification has to pin down more than its name</h3>
        <PointGrid points={SPEC_DEFINES} tint="bg-primary/10 text-primary" />
        <p className="max-w-prose text-sm text-pretty text-muted-foreground">
          And the specification author, the programmers, the QC reviewer and the pharmacometrician must all work from the
          same approved version of it.
        </p>
      </div>
    </Section>
  );
}

function WhatGoesWrong() {
  return (
    <Section
      id="what-goes-wrong"
      intro="When a specification is unclear, or people work from different copies, the problems don't announce themselves. They show up later, in QC, in pooled analyses or in the model."
    >
      <PointGrid points={CONSEQUENCES} tint="bg-warning/15 text-warning-foreground" />
    </Section>
  );
}

function WordAndExcel() {
  return (
    <Section
      id="word-and-excel"
      intro="Word and Excel are familiar, flexible and easy to share, and there's nothing wrong with them as formats. The difficulty is that a document or a spreadsheet isn't, by itself, a controlled system for keeping a specification structured, reviewed, approved and followed. It grows with the number of studies, variables, programmers, revisions and reviewers."
    >
      <div className="flex gap-3 rounded-xl border border-primary/30 bg-accent/40 px-5 py-4">
        <FileSpreadsheet className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <p className="text-sm text-pretty">
          <span className="font-semibold">Word and Excel are useful document formats.</span> They are not, on their own, a
          specification management system. Their own tools (validation rules, macros, templates, track changes, version
          history) can cover parts of it, but someone has to design, maintain and apply them in every file.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Challenge
          title="Which file is current?"
          text="Specifications change while the dataset is being built. Shared by email and saved in different folders, copies multiply, and a programmer can correctly implement an outdated rule that nobody notices until QC."
        >
          <ul className="grid gap-1 rounded-lg bg-muted p-3 font-mono text-xs">
            {FILE_COPIES.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </Challenge>

        <Challenge
          title="Same content, different shape"
          text="Two studies can hold the same information under different headings. A person understands both; a script or an automated check can't without manual adjustment."
        >
          <div className="grid gap-2">
            {TWO_LAYOUTS.map((layout) => (
              <div key={layout.study} className="overflow-x-auto">
                <table className="w-full text-xs">
                  <caption className="pb-1 text-left text-muted-foreground">{layout.study}</caption>
                  <thead className="bg-muted">
                    <tr>
                      {layout.headers.map((header) => (
                        <th key={header} className="px-2 py-1 text-left font-medium">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {layout.row.map((value, index) => (
                        <td key={value} className={`border-b px-2 py-1 ${index === 0 ? "font-mono" : ""}`}>
                          {value}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </Challenge>

        <Challenge
          title="No built-in rules"
          text="A document doesn't know what a pharmacometric specification needs. Unless checks are built into each file, nothing stops:"
        >
          <BulletList items={UNCHECKED} />
        </Challenge>

        <Challenge
          title="Reuse means copying by hand"
          text="With dozens of studies sharing similar popPK structures, starting a new specification from files means:"
        >
          <BulletList items={REUSE_STEPS} ordered />
          <p className="text-sm text-muted-foreground">Each step is a chance to carry an outdated definition forward.</p>
        </Challenge>

        <Challenge
          title="Changes are hard to trace"
          text="Say the definition of TAD changes after the pharmacometrician reviews it. Someone has to work out by hand:"
        >
          <BulletList items={CHANGE_QUESTIONS} />
        </Challenge>

        <Challenge
          title="Decisions live in different places"
          text="The pharmacometrician, the programmer, the QC programmer and the approver each leave comments, emails and approvals in their own places, so simple questions get hard:"
        >
          <BulletList items={TEAM_QUESTIONS} />
        </Challenge>
      </div>

      <Challenge
        title="Checking the dataset against the specification"
        text="A specification is only useful if the final dataset can be checked against it. From a free-form document, someone first reads it, pulls out the expected variables, compares them with the dataset (types, labels, units, derivations), records the differences, and does it all again after each update. It can be done, but it isn't connected: the specification has to follow a defined structure before checks can rely on it."
      />
    </Section>
  );
}

function HowItHelps() {
  return (
    <Section
      id="how-it-helps"
      intro="SpecSentinel keeps each specification as structured data in one shared place, with versions, review and approval built in, and still hands you Word and Excel when you need them."
    >
      <ul className="grid gap-3 md:grid-cols-2">
        {HELPS.map(({ icon, problem, answer, soon }) => (
          <li key={problem} className="flex gap-3 rounded-xl border bg-card p-4 shadow-xs">
            <IconSquare icon={icon} tint={soon ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"} />
            <div className="grid gap-1">
              <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {problem}
                {soon && (
                  <Badge variant="secondary" className="text-xs">
                    Coming
                  </Badge>
                )}
              </h3>
              <p className="text-sm text-pretty text-muted-foreground">{answer}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Research() {
  return (
    <Section
      id="research"
      intro="The case for a controlled specification rests on well-established principles of data management and on recent work in pharmacometric data programming."
    >
      <ol className="grid gap-4">
        <li className="grid gap-1 rounded-xl border bg-card p-5 shadow-xs">
          <h3 className="font-semibold">Data should be findable, interoperable and reusable</h3>
          <p className="text-sm text-pretty text-muted-foreground">
            The FAIR principles ask for rich, consistent metadata in a shared vocabulary, so that data can be understood,
            combined and reused, by people and by software. A dataset specification is exactly that metadata.
          </p>
          <p className="text-xs text-muted-foreground">
            Wilkinson MD, et al.{" "}
            <a
              href="https://doi.org/10.1038/sdata.2016.18"
              className="text-primary underline-offset-4 hover:underline"
              target="_blank"
              rel="noreferrer"
            >
              The FAIR Guiding Principles for scientific data management and stewardship
            </a>
            . Scientific Data 3, 160018 (2016).
          </p>
        </li>
        <li className="grid gap-1 rounded-xl border bg-card p-5 shadow-xs">
          <h3 className="font-semibold">Hand-written specifications drift apart</h3>
          <p className="text-sm text-pretty text-muted-foreground">
            Published experience with pharmacometric specifications describes how writing them by hand led to
            inconsistencies between analyses, and how standard templates, built-in checks, version history and an
            approval step addressed it, while still exporting to Word and PDF.
          </p>
        </li>
        <li className="grid gap-1 rounded-xl border bg-card p-5 shadow-xs">
          <h3 className="font-semibold">Automated QC needs a structured specification</h3>
          <p className="text-sm text-pretty text-muted-foreground">
            Research from 2023 on automated quality control of pharmacometric datasets showed that Word and Excel
            specifications can drive the checks, but only once they follow a defined structure of tables and fields. The
            format can work; the structure is what makes it reliable.
          </p>
        </li>
      </ol>
      <p className="max-w-prose text-sm text-pretty text-muted-foreground">
        A note on the problems listed on this page: the need for consistent derivations, naming, traceability,
        reproducibility, data integration and QC comes from this work directly. The examples of time alignment, merging
        and version mismatch are the practical consequences of not controlling those requirements.
      </p>
    </Section>
  );
}

function GetStarted() {
  return (
    <section
      aria-labelledby="get-started-title"
      className="grid justify-items-start gap-4 rounded-2xl border bg-accent/40 p-6 sm:p-8"
    >
      <h2 id="get-started-title" className="text-2xl font-semibold tracking-tight text-balance">
        Give your next dataset one source of truth
      </h2>
      <p className="max-w-prose text-pretty text-muted-foreground">
        Set up a project, write the specification with your team, send it for review and hand the approved version to
        your programmers.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" asChild>
          <Link href="/register">
            Create a specification
            <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/guide">Read the guide</Link>
        </Button>
      </div>
    </section>
  );
}
