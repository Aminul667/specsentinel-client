import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { AppForm } from "./AppForm";
import { AppMultiSelectField } from "./AppMultiSelectField";
import { AppSubmitButton } from "./AppSubmitButton";

const options = [
  { value: "u1", label: "Ann", description: "ann@example.com" },
  { value: "u2", label: "Ben", description: "ben@example.com" },
  { value: "u3", label: "Cleo", description: "cleo@example.com" },
];

function renderField(onSubmit: (values: { ids: string[] }) => void, ids: string[] = []) {
  render(
    <AppForm schema={z.object({ ids: z.array(z.string()) })} defaultValues={{ ids }} onSubmit={onSubmit}>
      <AppMultiSelectField name="ids" label="Programmers" options={options} placeholder="Nobody yet" />
      <AppSubmitButton>Save</AppSubmitButton>
    </AppForm>,
  );
}

describe("AppMultiSelectField", () => {
  it("picks several from the dropdown, by click or by searching and Enter", async () => {
    const onSubmit = vi.fn();
    renderField(onSubmit, ["u1"]);
    const button = screen.getByRole("button", { name: "Programmers" });
    expect(button).toHaveTextContent("Ann");

    await userEvent.click(button);
    expect(screen.getByRole("option", { name: /Ann/ })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("option", { name: /Cleo/ }));
    // Search by name or email; Enter ticks the highlighted one
    await userEvent.type(screen.getByRole("combobox", { name: "Search programmers" }), "ben@{Enter}");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await userEvent.keyboard("{Escape}");
    // In the list's order, with how many
    expect(button).toHaveTextContent("Ann, Ben, Cleo3");

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ ids: ["u1", "u3", "u2"] });
  });

  it("unticks, and says when nobody's picked", async () => {
    renderField(vi.fn(), ["u2"]);
    await userEvent.click(screen.getByRole("button", { name: "Programmers" }));
    await userEvent.click(screen.getByRole("option", { name: /Ben/ }));
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Programmers" })).toHaveTextContent("Nobody yet");
  });
});
