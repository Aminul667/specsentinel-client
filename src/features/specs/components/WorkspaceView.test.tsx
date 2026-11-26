import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { SpecVersionRead } from "@/api/generated/models";
import { WorkspaceView } from "./WorkspaceView";

let status: SpecVersionRead["status"] = "approved";
vi.mock("next/navigation", () => ({ useParams: () => ({ specId: "s1", version: "2" }) }));
vi.mock("@/api/generated/endpoints/specs/specs", () => ({
  useSpecsGetVersion: () => ({
    isPending: false,
    isError: false,
    data: {
      number: 2,
      label: "SPEC-1001-PPK-v2",
      status,
      spec: {
        id: "s1",
        identifier: "SPEC-1001-PPK",
        project: { id: "p1", code: "BX-100" },
        study: { id: "st1", number: "1001" },
      },
    },
  }),
}));

describe("WorkspaceView", () => {
  it("opens for an approved version", () => {
    status = "approved";
    render(<WorkspaceView />);
    expect(screen.getByRole("heading", { name: "SPEC-1001-PPK-v2" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to v2" })).toHaveAttribute("href", "/specs/s1/versions/2");
    expect(screen.queryByText("Only approved versions have a workspace")).not.toBeInTheDocument();
  });

  it("explains that only approved versions have one", () => {
    status = "draft";
    render(<WorkspaceView />);
    expect(screen.getByText("Only approved versions have a workspace")).toBeInTheDocument();
  });
});
