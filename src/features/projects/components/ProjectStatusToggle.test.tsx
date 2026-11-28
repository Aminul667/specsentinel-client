import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProjectCompletedNotice, ProjectStatusToggle } from "./ProjectStatusToggle";

const setStatus = vi.fn();
const refresh = vi.fn();
vi.mock("@/api/generated/endpoints/projects/projects", () => ({
  useProjectsSetProjectStatus: () => ({ mutateAsync: setStatus, isPending: false }),
}));
vi.mock("../hooks/useRefreshProjectData", () => ({ useRefreshProjectData: () => refresh }));

const project = (status: "ongoing" | "completed" | "reopened") => ({ id: "p1", code: "BX-100", status });

describe("ProjectStatusToggle", () => {
  beforeEach(() => {
    setStatus.mockReset().mockResolvedValue({});
    refresh.mockReset();
  });

  it("lets the owner complete an ongoing project, after asking", async () => {
    render(<ProjectStatusToggle project={project("ongoing")} canChange />);
    await userEvent.click(screen.getByRole("button", { name: /Status: Ongoing/ }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Mark BX-100 as completed?");
    expect(screen.getByRole("alertdialog")).toHaveTextContent(/read-only/);
    await userEvent.click(screen.getByRole("button", { name: "Mark as completed" }));
    await waitFor(() => expect(setStatus).toHaveBeenCalledWith({ projectId: "p1", data: { status: "completed" } }));
    expect(refresh).toHaveBeenCalled();
  });

  it("re-opens a completed project", async () => {
    render(<ProjectStatusToggle project={project("completed")} canChange />);
    await userEvent.click(screen.getByRole("button", { name: /Status: Completed/ }));
    await userEvent.click(screen.getByRole("button", { name: "Re-open project" }));
    await waitFor(() => expect(setStatus).toHaveBeenCalledWith({ projectId: "p1", data: { status: "reopened" } }));
  });

  it("is just the badge for anyone but the owner", () => {
    render(<ProjectStatusToggle project={project("reopened")} canChange={false} />);
    expect(screen.getByText("Re-opened")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("ProjectCompletedNotice", () => {
  it("says a completed project is read-only, and nothing otherwise", () => {
    const { rerender } = render(<ProjectCompletedNotice project={{ ...project("completed"), title: null }} />);
    expect(screen.getByRole("status")).toHaveTextContent("Project BX-100 is completed");
    expect(screen.getByRole("status")).toHaveTextContent("read-only");
    rerender(<ProjectCompletedNotice project={{ ...project("reopened"), title: null }} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
