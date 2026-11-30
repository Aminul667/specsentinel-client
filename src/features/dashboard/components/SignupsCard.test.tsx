import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SignupBars } from "./SignupsCard";

const days = Array.from({ length: 30 }, (_, index) => ({
  day: `2026-11-${String(index + 1).padStart(2, "0")}`,
  count: index === 29 ? 4 : index === 10 ? 2 : 0,
}));

describe("SignupBars", () => {
  it("shows the total, the busiest day, the first and last day, and a table of every day", () => {
    const { container } = render(<SignupBars days={days} />);
    expect(screen.getByText("6")).toBeInTheDocument(); // in 30 days
    expect(container.querySelector("figcaption")).toHaveTextContent("6 in 30 days · most in a day: 4");
    expect(screen.getByText("1 Nov", { selector: "span" })).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(31); // a header and a row per day
    // The tallest bar is the busiest day, the others in proportion
    expect(container.querySelector('[title="30 Nov: 4"] > div')).toHaveStyle({ height: "100%" });
    expect(container.querySelector('[title="11 Nov: 2"] > div')).toHaveStyle({ height: "50%" });
  });

  it("says 0 when nobody signed up", () => {
    const { container } = render(<SignupBars days={days.map((entry) => ({ ...entry, count: 0 }))} />);
    expect(container.querySelector("figcaption")).toHaveTextContent("0 in 30 days · most in a day: 0");
  });
});
