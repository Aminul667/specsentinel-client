import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { UnsavedChangesGuard } from "./UnsavedChangesGuard";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

describe("UnsavedChangesGuard", () => {
  beforeEach(() => push.mockReset());

  it("asks before following a link, and leaves only when confirmed", async () => {
    render(
      <>
        <UnsavedChangesGuard when />
        {/* A plain link on purpose: the guard watches every link on the page, Next.js's or not */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/specs/1">Back to the specification</a>
      </>,
    );
    await userEvent.click(screen.getByRole("link"));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Leave without saving?");
    expect(push).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Leave without saving" }));
    expect(push).toHaveBeenCalledWith("/specs/1");
  });

  it("stays out of the way when nothing is unsaved", async () => {
    render(
      <>
        <UnsavedChangesGuard when={false} />
        <a href="#elsewhere">Elsewhere</a>
      </>,
    );
    await userEvent.click(screen.getByRole("link"));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
