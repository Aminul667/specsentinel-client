import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { WaitingReview } from "@/api/generated/models";
import { WaitingReviewsCard } from "./WaitingReviewsCard";

let data: WaitingReview[] | undefined;
vi.mock("@/api/generated/endpoints/reviews/reviews", () => ({
  useReviewsListWaitingReviews: () => ({ data }),
}));

const item = {
  spec: { id: "s1", project: { code: "BX-100" }, study: { number: "1001" } },
  versionNumber: 2,
  label: "SPEC-1001-PPK-v2",
  submittedBy: { userId: "ann", name: "Ann", email: "ann@example.com" },
  submittedAt: "2026-11-23T10:00:00Z",
  changeNote: "Adds WT",
  openThreads: 3,
} as WaitingReview;

describe("WaitingReviewsCard", () => {
  it("lists what waits for your review, linking to each version", () => {
    data = [item];
    render(<WaitingReviewsCard />);
    expect(screen.getByText("Waiting for your review")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "SPEC-1001-PPK-v2" })).toHaveAttribute("href", "/specs/s1/versions/2");
    expect(screen.getByRole("link", { name: "Review" })).toHaveAttribute("href", "/specs/s1/versions/2");
    expect(screen.getByText("Adds WT")).toBeInTheDocument();
    expect(screen.getByText(/3 open/)).toBeInTheDocument();
  });

  it("shows nothing when nothing waits", () => {
    data = [];
    const { container } = render(<WaitingReviewsCard />);
    expect(container).toBeEmptyDOMElement();
  });
});
