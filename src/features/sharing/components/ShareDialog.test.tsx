import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ShareButton } from "./ShareDialog";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const props = { place: "projects", placeId: "p1", placeLabel: "project BX-100", afterLeaveHref: "/projects" } as const;

describe("ShareButton", () => {
  it("lets owners share", () => {
    render(<ShareButton {...props} permissions={["view", "edit", "share"]} />);
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
  });

  it("only shows who has access to other members", () => {
    render(<ShareButton {...props} permissions={["view", "edit"]} />);
    expect(screen.getByRole("button", { name: "People" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Share" })).not.toBeInTheDocument();
  });

  it("is absent for someone who sees it only through something inside it", () => {
    render(<ShareButton {...props} permissions={[]} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
