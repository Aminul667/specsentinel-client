import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DropdownMenu, DropdownMenuContent } from "@/components/ui/dropdown-menu";
import { ExportMenuItems } from "./ExportMenu";

const apiDownload = vi.fn();
const toastError = vi.fn();
vi.mock("@/lib/api/fetcher", async (original) => ({
  ...(await original<typeof import("@/lib/api/fetcher")>()),
  apiDownload: (...args: unknown[]) => apiDownload(...args),
}));
vi.mock("sonner", () => ({ toast: { error: (message: string) => toastError(message) } }));

const version = { number: 2, label: "SPEC-1001-PPK-v2" };

function renderOpenMenu() {
  render(
    <DropdownMenu open>
      <DropdownMenuContent>
        <ExportMenuItems specId="s1" version={version} />
      </DropdownMenuContent>
    </DropdownMenu>,
  );
}

describe("ExportMenuItems", () => {
  beforeEach(() => {
    apiDownload.mockReset();
    toastError.mockReset();
  });

  it("downloads the version in the chosen format, named after it", async () => {
    apiDownload.mockResolvedValue(undefined);
    renderOpenMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: /Excel/ }));
    await waitFor(() =>
      expect(apiDownload).toHaveBeenCalledWith("/v1/specs/s1/versions/2/export?format=xlsx", "SPEC-1001-PPK-v2.xlsx"),
    );
  });

  it("says why when the export fails", async () => {
    apiDownload.mockRejectedValue(new Error("Too many exports"));
    renderOpenMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: /Word/ }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Too many exports"));
  });
});
