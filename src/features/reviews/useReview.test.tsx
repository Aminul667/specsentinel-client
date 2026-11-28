import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PersonRead, ReviewRead, SpecVersionRead } from "@/api/generated/models";
import { DecisionDialog } from "./components/DecisionDialog";
import { reviewEvents } from "./components/ReviewHistory";
import { ReviewStateLine, useReview } from "./useReview";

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

/** The review state and actions, as the version header shows them. */
function ReviewPanel(props: Parameters<typeof useReview>[0]) {
  const { state, actions } = useReview(props);
  return (
    <>
      <ReviewStateLine state={state} />
      {actions}
    </>
  );
}

describe("useReview", () => {
  beforeEach(() => {
    meId = "ann";
  });

  it("offers a finished draft for review", () => {
    render(<ReviewPanel specId="s1" version={version("draft", [])} ready />);
    expect(screen.getByRole("button", { name: "Submit for review" })).toBeInTheDocument();
  });

  it("offers nothing while setup isn't finished", () => {
    render(<ReviewPanel specId="s1" version={version("draft", [])} ready={false} />);
    expect(screen.getByRole("status")).toHaveTextContent("Not submitted yet");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("lets a picked reviewer decide", () => {
    meId = "ben";
    render(<ReviewPanel specId="s1" version={version("in_review", [review()], ["view", "review"])} ready />);
    expect(screen.getByText("Waiting for your review")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Request changes" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Withdraw" })).not.toBeInTheDocument();
  });

  it("never lets the submitter decide, but lets them withdraw", () => {
    render(<ReviewPanel specId="s1" version={version("in_review", [review()], ["view", "review"])} ready />);
    expect(screen.getByText("In review")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Withdraw" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Reviewers: Ben");
  });

  it("lists reviewers invited by email who haven't accepted yet", () => {
    render(
      <ReviewPanel specId="s1" version={version("in_review", [review({ invited: ["new@example.com"] })])} ready />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Reviewers: Ben · Invited, not accepted yet: new@example.com");
  });

  it("says so when nobody is left to decide", () => {
    render(<ReviewPanel specId="s1" version={version("in_review", [review({ reviewers: [] })])} ready />);
    expect(screen.getByText(/Withdraw it and submit it again/)).toBeInTheDocument();
  });

  it("shows the requested changes and offers to submit again", () => {
    const sentBack = review({
      outcome: "changes_requested",
      decidedBy: ben,
      decidedAt: "2026-11-21T10:00:00Z",
      comment: "Fix EVID",
    });
    render(<ReviewPanel specId="s1" version={version("changes_requested", [sentBack])} ready />);
    expect(screen.getByRole("status")).toHaveTextContent(/^Changes requested by Ben on /);
    expect(screen.getByText("Fix EVID")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit again" })).toBeInTheDocument();
  });
});

describe("useReview, once approved", () => {
  it("says who approved it and when, with nothing left to do", () => {
    const approved = review({ outcome: "approved", decidedBy: ben, decidedAt: "2026-11-21T10:00:00Z" });
    render(<ReviewPanel specId="s1" version={version("approved", [approved])} ready />);
    expect(screen.getByRole("status")).toHaveTextContent(/^Approved by Ben on /);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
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
