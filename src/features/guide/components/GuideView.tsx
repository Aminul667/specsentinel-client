import { Lightbulb } from "lucide-react";
import Image from "next/image";
import { Fragment } from "react";

import { Badge } from "@/components/ui/badge";
import { GUIDE_STEPS, type GuideShot, type GuideStep, SHOT_SIZE } from "../steps";
import { GuideToc } from "./GuideToc";

/** Text with **bold** parts. */
export function Bold({ text }: { text: string }) {
  return text.split("**").map((part, index) =>
    index % 2 === 1 ? (
      <strong key={index} className="font-semibold text-foreground">
        {part}
      </strong>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

/** /guide: how to use SpecSentinel, step by step, each with screenshots of the app. */
export function GuideView() {
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-10 px-4 pt-12 pb-24">
      <header className="grid max-w-2xl gap-3">
        <Badge variant="secondary" className="w-fit">
          Guide
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">How to use SpecSentinel</h1>
        <p className="text-lg text-pretty text-muted-foreground">
          From your first project to a reviewed, approved specification and the programmers&apos; workspace: every step,
          with screenshots.
        </p>
      </header>

      <div className="grid items-start gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <GuideToc steps={GUIDE_STEPS.map(({ id, title }) => ({ id, title }))} />
        <div className="grid gap-16">
          {GUIDE_STEPS.map((step, index) => (
            <StepSection key={step.id} step={step} number={index + 1} />
          ))}
        </div>
      </div>
    </main>
  );
}

function StepSection({ step, number }: { step: GuideStep; number: number }) {
  return (
    <section id={step.id} aria-labelledby={`${step.id}-title`} className="grid scroll-mt-24 gap-6">
      <div className="grid gap-2">
        <div className="flex items-center gap-3">
          <span
            className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground tabular-nums"
            aria-hidden
          >
            {number}
          </span>
          <h2 id={`${step.id}-title`} className="text-2xl font-semibold tracking-tight text-balance">
            {step.title}
          </h2>
        </div>
        <p className="max-w-prose text-pretty text-muted-foreground">{step.intro}</p>
      </div>

      {step.shots.map((shot) => (
        <ShotFigure key={shot.shot} shot={shot} />
      ))}

      {step.tips?.map((tip) => (
        <p key={tip} className="flex max-w-prose gap-2 rounded-lg border bg-accent/40 px-4 py-3 text-sm">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            <Bold text={tip} />
          </span>
        </p>
      ))}
    </section>
  );
}

function ShotFigure({ shot }: { shot: GuideShot }) {
  return (
    <figure className="grid gap-3">
      {shot.actions && (
        <ol className="grid max-w-prose list-decimal gap-1 pl-5 text-sm text-muted-foreground marker:text-muted-foreground">
          {shot.actions.map((action) => (
            <li key={action}>
              <Bold text={action} />
            </li>
          ))}
        </ol>
      )}
      <Image
        src={`/images/guide/${shot.shot}.jpg`}
        alt={shot.alt}
        width={SHOT_SIZE.width}
        height={SHOT_SIZE.height}
        sizes="(min-width: 1024px) 860px, 100vw"
        className="w-full rounded-xl border shadow-sm"
      />
      <figcaption className="text-sm text-muted-foreground">{shot.caption}</figcaption>
    </figure>
  );
}
