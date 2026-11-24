import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { MyInvitation } from "@/api/generated/models";
import { InvitationsCard } from "./InvitationsCard";

const push = vi.fn();
const accept = vi.fn(async () => ({ scope: "project", scopeId: "p1", label: "project BX-100", path: null }));
let data: MyInvitation[] = [];

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/features/projects/hooks/useRefreshProjectData", () => ({ useRefreshProjectData: () => vi.fn() }));
vi.mock("@/features/notifications/hooks/useRefreshNotifications", () => ({
  useRefreshNotifications: () => vi.fn(),
}));
vi.mock("@/api/generated/endpoints/sharing/sharing", () => ({
  getSharingListMyInvitationsQueryKey: () => ["/v1/invitations/mine"],
  useSharingListMyInvitations: () => ({ data }),
  useSharingAcceptMyInvitation: () => ({ mutateAsync: accept, isPending: false }),
}));

const renderCard = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InvitationsCard />
    </QueryClientProvider>,
  );

describe("InvitationsCard", () => {
  it("accepts an invitation and opens what it's for", async () => {
    data = [
      {
        id: "i1",
        scope: "project",
        label: "project BX-100",
        role: "viewer",
        invitedBy: "Ann",
        createdAt: "2026-11-24T10:00:00Z",
        expiresAt: "2026-11-27T10:00:00Z",
      },
    ];
    renderCard();
    expect(screen.getByText("project BX-100")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(accept).toHaveBeenCalledWith({ invitationId: "i1" });
    expect(push).toHaveBeenCalledWith("/projects/p1");
  });

  it("shows nothing without invitations", () => {
    data = [];
    const { container } = renderCard();
    expect(container).toBeEmptyDOMElement();
  });
});
