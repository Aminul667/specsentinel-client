import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { innerAccessNote, RoleBadge } from "./Badges";

describe("innerAccessNote", () => {
  it("says which role, where, and that it isn't the whole project", () => {
    expect(innerAccessNote({ role: "reviewer", places: ["SPEC-1001-PPK"] }, "project")).toBe(
      "You're a reviewer on SPEC-1001-PPK only, not on the whole project.",
    );
    expect(innerAccessNote({ role: "editor", places: ["study 1001", "SPEC-1002-ER"] }, "study")).toBe(
      "You're an editor on study 1001 and SPEC-1002-ER only, not on the whole study.",
    );
  });

  it("shortens a long list of places", () => {
    const places = ["SPEC-1001-PPK", "SPEC-1001-ER", "SPEC-1002-PPK", "SPEC-1002-ER", "SPEC-1003-PPK"];
    expect(innerAccessNote({ role: "viewer", places }, "project")).toContain(
      "SPEC-1001-PPK, SPEC-1001-ER, SPEC-1002-PPK and 2 more only",
    );
  });
});

describe("RoleBadge", () => {
  it("shows the user's own role as it is", () => {
    render(<RoleBadge role="owner" />);
    expect(screen.getByText("Owner")).toBeInTheDocument();
  });

  it("shows the role inside instead of 'Limited access', with the note on focus", async () => {
    render(
      <TooltipProvider>
        <RoleBadge role={null} innerAccess={{ role: "reviewer", places: ["SPEC-1001-PPK"] }} />
      </TooltipProvider>,
    );
    const badge = screen.getByText("Reviewer");
    expect(screen.queryByText("Limited access")).not.toBeInTheDocument();
    expect(badge).toHaveAccessibleName("Reviewer: You're a reviewer on SPEC-1001-PPK only, not on the whole project.");
    fireEvent.focus(badge);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("You're a reviewer on SPEC-1001-PPK only");
  });
});
