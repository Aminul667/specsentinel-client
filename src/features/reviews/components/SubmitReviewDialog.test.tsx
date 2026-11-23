import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ReviewerCandidate } from "@/api/generated/models";
import { SubmitReviewDialog } from "./SubmitReviewDialog";

const mutateAsync = vi.fn();
let candidates: ReviewerCandidate[] = [];
vi.mock("@/features/projects/hooks/useRefreshProjectData", () => ({ useRefreshProjectData: () => vi.fn() }));
vi.mock("@/api/generated/endpoints/reviews/reviews", () => ({
  useReviewsSubmitForReview: () => ({ isPending: false, mutateAsync }),
  useReviewsListReviewers: () => ({ isPending: false, isError: false, data: candidates }),
}));

const rev: ReviewerCandidate = { userId: "rev", name: "Rev", email: "rev@example.com", role: "reviewer" };

async function openDialog() {
  render(
    <SubmitReviewDialog
      specId="s1"
      version={{ number: 1, label: "SPEC-1001-PPK-v1" }}
      trigger={<button>Open</button>}
    />,
  );
  await userEvent.click(screen.getByRole("button", { name: "Open" }));
  return screen.getByRole("dialog");
}

describe("SubmitReviewDialog", () => {
  beforeEach(() => {
    mutateAsync.mockReset();
    candidates = [];
  });

  it("invites reviewers by email when nobody can review yet", async () => {
    const dialog = await openDialog();
    expect(within(dialog).getByText(/Nobody else can review this specification yet/)).toBeInTheDocument();

    const input = within(dialog).getByLabelText("Invite reviewers by email");
    await userEvent.type(input, "not-an-email{Enter}");
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Enter a valid email address.");
    await userEvent.clear(input);
    await userEvent.type(input, "New@Example.com{Enter}");
    expect(within(dialog).getByText("new@example.com")).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: "Submit for review" }));
    expect(mutateAsync).toHaveBeenCalledWith({
      specId: "s1",
      number: 1,
      data: { reviewerIds: [], inviteEmails: ["new@example.com"], changeNote: "" },
    });
  });

  it("ticks someone who can already review instead of inviting them", async () => {
    candidates = [rev];
    const dialog = await openDialog();
    await userEvent.type(within(dialog).getByLabelText("Invite reviewers by email"), "rev@example.com{Enter}");
    expect(within(dialog).getByRole("checkbox", { name: /Rev/ })).toBeChecked();
    expect(within(dialog).queryByRole("button", { name: "Remove rev@example.com" })).not.toBeInTheDocument();
  });

  it("needs someone to review it", async () => {
    candidates = [rev];
    const dialog = await openDialog();
    await userEvent.click(within(dialog).getByRole("button", { name: "Submit for review" }));
    expect(await within(dialog).findByText("Pick a reviewer, or invite one by email.")).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });
});
