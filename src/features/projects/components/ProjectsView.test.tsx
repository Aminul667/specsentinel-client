import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { ProjectRead } from "@/api/generated/models";
import { ProjectsView } from "./ProjectsView";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/projects",
  useSearchParams: () => new URLSearchParams(),
}));
let projects: ProjectRead[] = [];
vi.mock("@/api/generated/endpoints/projects/projects", () => ({
  useProjectsListProjects: () => ({
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    data: { data: projects, meta: { page: 1, limit: 20, total: projects.length, totalPages: 1 } },
  }),
  useProjectsDeleteProject: () => ({ mutateAsync: vi.fn() }),
  useProjectsSetProjectStatus: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("../hooks/useRefreshProjectData", () => ({ useRefreshProjectData: () => vi.fn() }));
// The dialogs themselves are tested elsewhere: here, which one opens
vi.mock("@/features/sharing/components/ShareDialog", () => ({
  ShareDialog: ({ placeLabel, canShare }: { placeLabel: string; canShare: boolean }) => (
    <div role="dialog">{canShare ? `Share ${placeLabel}` : `People with access to ${placeLabel}`}</div>
  ),
}));
vi.mock("./ProjectFormDialog", () => ({
  CreateProjectDialog: () => null,
  EditProjectDialog: ({ project }: { project: ProjectRead }) => <div role="dialog">Edit {project.code}</div>,
}));

const project = (role: ProjectRead["myRole"], permissions: string[]): ProjectRead => ({
  id: "p1",
  code: "BX-100",
  title: "BX-100 development program",
  compound: "BX-100",
  indication: null,
  description: null,
  status: "ongoing",
  studyCount: 1,
  myRole: role,
  innerAccess: null,
  permissions,
  createdAt: "2026-11-28T10:00:00Z",
  updatedAt: "2026-11-28T10:00:00Z",
});

async function openMenu() {
  await userEvent.click(screen.getByRole("button", { name: "Actions for BX-100" }));
  return screen.getByRole("menu");
}

describe("a project's row menu", () => {
  it("has Edit and Share for its owner; Share opens the share dialog", async () => {
    projects = [project("owner", ["delete", "edit", "export", "share", "view"])];
    render(<ProjectsView />);
    const menu = await openMenu();
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Open", "Edit", "Share", "ArchiveSoon", "Delete"]);
    await userEvent.click(within(menu).getByRole("menuitem", { name: "Share" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Share project BX-100");
  });

  it("opens Edit from the menu", async () => {
    projects = [project("owner", ["delete", "edit", "export", "share", "view"])];
    render(<ProjectsView />);
    await userEvent.click(within(await openMenu()).getByRole("menuitem", { name: "Edit" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Edit BX-100");
  });

  it("shows a viewer who has access instead, and nothing to edit or delete", async () => {
    projects = [project("viewer", ["export", "view"])];
    render(<ProjectsView />);
    const menu = await openMenu();
    expect(within(menu).queryByRole("menuitem", { name: "Edit" })).not.toBeInTheDocument();
    expect(within(menu).queryByRole("menuitem", { name: "Delete" })).not.toBeInTheDocument();
    await userEvent.click(within(menu).getByRole("menuitem", { name: "People" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("People with access to project BX-100");
  });
});
