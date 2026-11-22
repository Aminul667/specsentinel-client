import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { SpecColumn } from "@/api/generated/models";
import { StatusValuesDialog } from "./StatusValuesDialog";

const textColumn: SpecColumn = { id: "c1", name: "Check", type: "text", options: [], locked: false, width: null };

describe("StatusValuesDialog", () => {
  it("collects values, refuses repeats, and saves them", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(<StatusValuesDialog column={textColumn} onClose={onClose} onSave={onSave} />);

    const input = screen.getByLabelText("Add a value");
    await userEvent.type(input, "Draft{Enter}");
    await userEvent.type(input, "Done{Enter}");
    await userEvent.type(input, "done{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent("done is already in the list.");

    await userEvent.click(screen.getByRole("button", { name: "Make it a status column" }));
    expect(onSave).toHaveBeenCalledWith(["Draft", "Done"]);
    expect(onClose).toHaveBeenCalled();
  });

  it("needs at least one value", async () => {
    const onSave = vi.fn();
    render(<StatusValuesDialog column={textColumn} onClose={vi.fn()} onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: "Make it a status column" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Add at least one value.");
    expect(onSave).not.toHaveBeenCalled();
  });
});
