import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Crown, Eye } from "lucide-react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { AppForm } from "./AppForm";
import { AppSelectField } from "./AppSelectField";
import { AppSubmitButton } from "./AppSubmitButton";

// Radix's select uses browser features jsdom lacks
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => undefined;
  Element.prototype.scrollIntoView ??= () => undefined;
});

const options = [
  { value: "viewer", label: "Viewer", description: "Reads and exports", icon: Eye },
  { value: "owner", label: "Owner", description: "Everything, including inviting people", icon: Crown },
];

function renderField(onSubmit: (values: { role: string }) => void) {
  render(
    <AppForm schema={z.object({ role: z.string() })} defaultValues={{ role: "viewer" }} onSubmit={onSubmit}>
      <AppSelectField name="role" label="Role" options={options} />
      <AppSubmitButton>Save</AppSubmitButton>
    </AppForm>,
  );
}

describe("AppSelectField", () => {
  it("shows the chosen option's name closed, and every option with its description open", async () => {
    const onSubmit = vi.fn();
    renderField(onSubmit);
    const field = screen.getByRole("combobox", { name: "Role" });
    expect(field).toHaveTextContent("Viewer");
    expect(field).not.toHaveTextContent("Reads and exports"); // the name only, closed

    await userEvent.click(field);
    const list = await screen.findByRole("listbox");
    expect(within(list).getByRole("option", { name: /Owner/ })).toHaveTextContent(
      "Everything, including inviting people",
    );
    expect(list.querySelectorAll("svg[aria-hidden]").length).toBeGreaterThanOrEqual(2); // their icons

    await userEvent.click(within(list).getByRole("option", { name: /Owner/ }));
    expect(field).toHaveTextContent("Owner");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ role: "owner" });
  });
});
