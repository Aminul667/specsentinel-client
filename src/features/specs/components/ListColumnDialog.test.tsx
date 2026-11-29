import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { SpecColumn } from "@/api/generated/models";
import { ListColumnDialog } from "./ListColumnDialog";

const column = (id: string, extra: Partial<SpecColumn> = {}): SpecColumn => ({
  id,
  name: id,
  type: "text",
  options: [],
  valuesFrom: "own",
  valuesColumn: null,
  locked: false,
  width: null,
  ...extra,
});
const check = column("Check");

describe("ListColumnDialog", () => {
  it("collects its own values, refuses repeats, and saves them", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(<ListColumnDialog column={check} columns={[check]} onClose={onClose} onSave={onSave} />);

    const input = screen.getByLabelText("Add a value");
    await userEvent.type(input, "Draft{Enter}");
    await userEvent.type(input, "Done{Enter}");
    await userEvent.type(input, "done{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent("done is already in the list.");

    await userEvent.click(screen.getByRole("button", { name: "Make it a list column" }));
    expect(onSave).toHaveBeenCalledWith({ valuesFrom: "own", options: ["Draft", "Done"], valuesColumn: null });
    expect(onClose).toHaveBeenCalled();
  });

  it("needs at least one of its own values", async () => {
    const onSave = vi.fn();
    render(<ListColumnDialog column={check} columns={[check]} onClose={vi.fn()} onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: "Make it a list column" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Add at least one value.");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("links to the source datasets or another text column", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const variable = column("Variable");
    const notes = column("Notes", { type: "rich_text" });
    render(<ListColumnDialog column={check} columns={[variable, notes, check]} onClose={vi.fn()} onSave={onSave} />);

    // Codelists and people aren't available yet
    expect(screen.getByRole("radio", { name: /A codelist/ })).toBeDisabled();
    expect(screen.getByRole("radio", { name: /People/ })).toBeDisabled();

    await userEvent.click(screen.getByRole("radio", { name: /Another column/ }));
    expect(screen.queryByLabelText("Add a value")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Make it a list column" }));
    // The only other text column is picked already
    expect(onSave).toHaveBeenLastCalledWith({ valuesFrom: "column", options: [], valuesColumn: "Variable" });
  });

  it("can't link to another column when there's no other text column", () => {
    render(<ListColumnDialog column={check} columns={[check]} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByRole("radio", { name: /Another column/ })).toBeDisabled();
    expect(screen.getByText("No other text column to take values from yet.")).toBeInTheDocument();
  });
});
