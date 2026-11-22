import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CurrentUser, InvitationPreview } from "@/api/generated/models";
import { InvitationView } from "./InvitationView";

// What the page reads, controlled per test
let preview: InvitationPreview;
let me: CurrentUser | null;

vi.mock("next/navigation", () => ({
  useParams: () => ({ token: "abc" }),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/api/generated/endpoints/sharing/sharing", () => ({
  useSharingPreviewInvitation: () => ({ isPending: false, isError: false, data: preview }),
  useSharingAcceptInvitation: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));
vi.mock("@/features/auth/hooks/useMe", () => ({ useMe: () => ({ isPending: false, data: me }) }));
vi.mock("@/features/auth/hooks/useLogout", () => ({ useLogout: () => ({ isPending: false, mutate: vi.fn() }) }));
vi.mock("@/features/projects/hooks/useRefreshProjectData", () => ({ useRefreshProjectData: () => vi.fn() }));

const user = (email: string, emailVerified = true) =>
  ({ id: "u1", email, name: "Ben", emailVerified }) as CurrentUser;

describe("InvitationView", () => {
  beforeEach(() => {
    preview = {
      scope: "spec",
      label: "SPEC-1001-PPK",
      role: "reviewer",
      email: "ben@example.com",
      invitedBy: "Ann",
      expiresAt: "2026-11-24T10:00:00Z",
      status: "pending",
    };
    me = null;
  });

  it("asks a signed-out visitor to sign in or sign up, coming back here", () => {
    render(<InvitationView />);
    expect(screen.getByRole("heading", { name: "Ann invited you to SPEC-1001-PPK" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in to accept" })).toHaveAttribute(
      "href",
      "/login?next=%2Finvitations%2Fabc",
    );
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      "/register?next=%2Finvitations%2Fabc",
    );
  });

  it("explains when signed in with another email, and offers to switch", () => {
    me = user("eve@example.com");
    render(<InvitationView />);
    expect(screen.getByRole("status")).toHaveTextContent("signed in as eve@example.com");
    expect(screen.getByRole("button", { name: "Sign out and use ben@example.com" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Accept invitation" })).not.toBeInTheDocument();
  });

  it("asks to verify the email first", () => {
    me = user("ben@example.com", false);
    render(<InvitationView />);
    expect(screen.getByRole("status")).toHaveTextContent("Verify your email address first");
  });

  it("offers to accept when it's the invited, verified address", () => {
    me = user("ben@example.com");
    render(<InvitationView />);
    expect(screen.getByRole("button", { name: "Accept invitation" })).toBeEnabled();
  });

  it("says why an expired invitation can't be used", () => {
    preview = { ...preview, status: "expired" };
    render(<InvitationView />);
    expect(screen.getByText(/This invitation expired on .* Ask Ann for a new one\./)).toBeInTheDocument();
  });
});
