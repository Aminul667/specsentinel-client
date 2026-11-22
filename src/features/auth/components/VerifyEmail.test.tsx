import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { VerifyEmail } from "./VerifyEmail";

// The link's query, controlled per test
let query = "";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(query) }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ setQueryData: vi.fn() }) }));
vi.mock("@/api/generated/endpoints/auth/auth", () => ({
  getAuthMeQueryKey: () => ["/v1/auth/me"],
  // The token has just been verified
  useAuthVerifyEmail: () => ({ isSuccess: true, isError: false, data: { name: "Ben" }, mutate: vi.fn() }),
}));

describe("VerifyEmail", () => {
  beforeEach(() => {
    query = "";
  });

  it("continues to the page the link carries, e.g. an invitation", () => {
    query = "token=abc&next=%2Finvitations%2Fxyz";
    render(<VerifyEmail />);
    expect(screen.getByRole("link", { name: "Continue" })).toHaveAttribute("href", "/invitations/xyz");
  });

  it("goes to the dashboard otherwise, and never to another site", () => {
    query = "token=abc&next=https%3A%2F%2Fevil.example";
    render(<VerifyEmail />);
    expect(screen.getByRole("link", { name: "Go to your dashboard" })).toHaveAttribute("href", "/dashboard");
  });
});
