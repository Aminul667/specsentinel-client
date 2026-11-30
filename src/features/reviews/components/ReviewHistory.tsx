import type { PersonRead, ReviewOutcome, ReviewRead } from "@/api/generated/models";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { formatDateTime } from "@/lib/format";

const OUTCOMES: Record<ReviewOutcome, string> = {
  approved: "Approved",
  changes_requested: "Changes requested",
  withdrawn: "Withdrawn",
};

type Event = {
  key: string;
  what: string;
  who: PersonRead | null;
  when: string;
  text: string | null;
  /** For a submission: who was asked to review it. */
  asked?: string;
};

/** Who was asked: the reviewers picked, and anyone invited by email who hadn't accepted. */
export function askedText(review: ReviewRead): string {
  const invited = review.invited ?? [];
  return [
    review.reviewers.length > 0 && `Reviewers: ${review.reviewers.map((person) => person.name).join(", ")}`,
    invited.length > 0 && `Invited, not accepted yet: ${invited.join(", ")}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Each review as two events: submitted (or resubmitted), then how it ended. */
export function reviewEvents(reviews: ReviewRead[]): Event[] {
  return reviews.flatMap((review, index) => {
    const submitted: Event = {
      key: `${review.id}-submitted`,
      what: index === 0 ? "Submitted for review" : "Submitted again",
      who: review.submittedBy,
      when: review.submittedAt,
      text: review.changeNote,
      asked: askedText(review),
    };
    if (!review.outcome || !review.decidedAt) return [submitted];
    return [
      submitted,
      {
        key: `${review.id}-decided`,
        what: OUTCOMES[review.outcome],
        who: review.decidedBy,
        when: review.decidedAt,
        text: review.comment,
      },
    ];
  });
}

/** The version's review history as a timeline, newest last. */
export function ReviewHistory({ reviews }: { reviews: ReviewRead[] }) {
  const events = reviewEvents(reviews);
  return (
    <section aria-labelledby="review-history-heading" className="grid gap-4">
      <SectionHeader
        id="review-history-heading"
        title="Review history"
        description="Every submission for review and how it ended."
      />
      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground">Not submitted for review yet.</p>
      ) : (
        <ol className="grid gap-4 border-l pl-5">
          {events.map((event) => (
            <li key={event.key} className="relative grid gap-1">
              <span className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-background bg-primary" />
              <p className="text-sm">
                <span className="font-medium">{event.what}</span>
                {event.who && <span className="text-muted-foreground"> by {event.who.name}</span>}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">{formatDateTime(event.when)}</p>
              {event.asked && <p className="text-sm text-muted-foreground">{event.asked}</p>}
              {event.text && <p className="text-sm whitespace-pre-line text-pretty">{event.text}</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
