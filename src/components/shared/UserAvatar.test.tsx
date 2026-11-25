import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { initialsOf, UserAvatar } from "./UserAvatar";

describe("UserAvatar", () => {
  it("uses first and last initials", () => {
    expect(initialsOf("Md. Aminul Islam")).toBe("MI");
    expect(initialsOf("Reviewer")).toBe("R");
    expect(initialsOf("  ")).toBe("?");
  });

  it("shows initials until a picture has loaded (or when there's none)", () => {
    render(<UserAvatar user={{ name: "Ann Lee", imageUrl: "https://example.com/ann.png" }} />);
    expect(screen.getByText("AL")).toBeInTheDocument();
  });
});
