import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { CollapsibleCard } from "./CollapsibleCard";

describe("CollapsibleCard", () => {
  it("shows only its title and summary until opened, then its content", async () => {
    render(
      <CollapsibleCard title="Source datasets" summary="2 datasets">
        <p>DM and ADSL</p>
      </CollapsibleCard>,
    );
    const toggle = screen.getByRole("button", { name: /source datasets/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("2 datasets")).toBeInTheDocument();
    expect(screen.queryByText("DM and ADSL")).not.toBeVisible();

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("DM and ADSL")).toBeVisible();
    expect(screen.queryByText("2 datasets")).not.toBeInTheDocument();
  });

  it("opens and closes independently of other cards", async () => {
    render(
      <>
        <CollapsibleCard title="One">first</CollapsibleCard>
        <CollapsibleCard title="Two">second</CollapsibleCard>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "One" }));
    await userEvent.click(screen.getByRole("button", { name: "Two" }));
    expect(screen.getByText("first")).toBeVisible();
    expect(screen.getByText("second")).toBeVisible();
  });
});
