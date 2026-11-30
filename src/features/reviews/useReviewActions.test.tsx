import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PersonRead, ReviewRead, SpecVersionRead } from "@/api/generated/models";
import { DecisionDialog } from "./components/DecisionDialog";
import { askedText, reviewEvents } from "./components/ReviewHistory";
import { useReviewActions } from "./useReviewActions";

let meId = "ann";
vi.mock("@/features/auth/hooks/useMe", () => ({ useMe: () => ({ data: { id: meId } }) }));
vi.mock("@/features/projects/hooks/useRefreshProjectData", () => ({ useRefreshProjectData: () => vi.fn() }));
vi.mock("@/api/generated/endpoints/comments/comments", () => ({ useCommentsListThreads: () => ({ data: [] }) }));
vi.mock("@/api/generated/endpoints/reviews/reviews", () => ({
  useReviewsWithdrawReview: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useReviewsDecideReview: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useReviewsSubmitForReview: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useReviewsListReviewers: () => ({ isPending: true }),
}));

const person = (userId: string, name: string): PersonRead => ({ userId, name, email: `${userId}@example.com` });
const ann = person("ann", "Ann");
const ben = person("ben", "Ben");

function review(overrides: Partial<ReviewRead> = {}): ReviewRead {
  return {
    id: "r1",
    submittedBy: ann,
    submittedAt: "2026-11-20T10:00:00Z",
    changeNote: "Adds WT",
    reviewers: [ben],
    invited: [],
    outcome: null,
    decidedBy: null,
    decidedAt: null,
    comment: null,
    ...overrides,
  };
}

function version(status: SpecVersionRead["status"], reviews: ReviewRead[], permissions = ["view", "edit"]) {
  return { number: 1, label: "SPEC-1001-PPK-v1", status, reviews, permissions } as SpecVersionRead;
}

/** The review buttons, as the version header shows them. */
function ReviewButtons(props: Parameters<typeof useReviewActions>[0]) {
  return <>{useReviewActions(props)}</>;
}

describe("useReviewActions", () => {
  beforeEach(() => {
    meId = "ann";
  });

  it("offers a finished draft for review", () => {
    render(<ReviewButtons specId="s1" version={version("draft", [])} ready />);
    expect(screen.getByRole("button", { name: "Submit for review" })).toBeInTheDocument();
  });

  it("offers nothing while setup isn't finished", () => {
    const { container } = render(<ReviewButtons specId="s1" version={version("draft", [])} ready={false} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lets a picked reviewer decide", () => {
    meId = "ben";
    render(<ReviewButtons specId="s1" version={version("in_review", [review()], ["view", "review"])} ready />);
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Request changes" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Withdraw" })).not.toBeInTheDocument();
  });

  it("never lets the submitter decide, but lets them withdraw", () => {
    render(<ReviewButtons specId="s1" version={version("in_review", [review()], ["view", "review"])} ready />);
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Withdraw" })).toBeInTheDocument();
  });

  it("offers nothing in review to someone who's neither the submitter nor a reviewer", () => {
    meId = "cleo";
    const { container } = render(
      <ReviewButtons specId="s1" version={version("in_review", [review()], ["view", "comment"])} ready />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("offers to submit again once changes were requested", () => {
    const sentBack = review({ outcome: "changes_requested", decidedBy: ben, decidedAt: "2026-11-21T10:00:00Z" });
    render(<ReviewButtons specId="s1" version={version("changes_requested", [sentBack])} ready />);
    expect(screen.getByRole("button", { name: "Submit again" })).toBeInTheDocument();
  });

  it("offers nothing once approved", () => {
    const approved = review({ outcome: "approved", decidedBy: ben, decidedAt: "2026-11-21T10:00:00Z" });
    const { container } = render(<ReviewButtons specId="s1" version={version("approved", [approved])} ready />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("askedText", () => {
  it("names the reviewers, and anyone invited by email who hadn't accepted", () => {
    expect(askedText(review())).toBe("Reviewers: Ben");
    expect(askedText(review({ invited: ["new@example.com"] }))).toBe(
      "Reviewers: Ben · Invited, not accepted yet: new@example.com",
    );
    expect(askedText(review({ reviewers: [] }))).toBe("");
  });
});

describe("reviewEvents", () => {
  it("lists each submission and how it ended, in order", () => {
    const events = reviewEvents([
      review({ outcome: "changes_requested", decidedBy: ben, decidedAt: "2026-11-21T10:00:00Z", comment: "Fix EVID" }),
      review({ id: "r2", changeNote: "Fixed EVID" }),
    ]);
    expect(events.map((event) => [event.what, event.who?.name, event.text])).toEqual([
      ["Submitted for review", "Ann", "Adds WT"],
      ["Changes requested", "Ben", "Fix EVID"],
      ["Submitted again", "Ann", "Fixed EVID"],
    ]);
  });
});

describe("DecisionDialog", () => {
  it("warns about open comments when approving", async () => {
    render(
      <DecisionDialog
        specId="s1"
        version={{ number: 1, label: "SPEC-1001-PPK-v1" }}
        decision="approve"
        openThreads={3}
        trigger={<button>Open</button>}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByText("3 open comments on the table")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Approve anyway" })).toBeInTheDocument();
  });
});
