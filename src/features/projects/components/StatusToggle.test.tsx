import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CompletedNotice, ProjectStatusToggle, StudyStatusToggle } from "./StatusToggle";

const setProjectStatus = vi.fn();
const setStudyStatus = vi.fn();
const refresh = vi.fn();
vi.mock("@/api/generated/endpoints/projects/projects", () => ({
  useProjectsSetProjectStatus: () => ({ mutateAsync: setProjectStatus, isPending: false }),
}));
vi.mock("@/api/generated/endpoints/studies/studies", () => ({
  useStudiesSetStudyStatus: () => ({ mutateAsync: setStudyStatus, isPending: false }),
}));
vi.mock("../hooks/useRefreshProjectData", () => ({ useRefreshProjectData: () => refresh }));

type Status = "ongoing" | "completed" | "reopened";
const project = (status: Status) => ({ id: "p1", code: "BX-100", title: null, status });
const study = (status: Status) => ({ id: "s1", number: "1001", title: null, status });

beforeEach(() => {
  setProjectStatus.mockReset().mockResolvedValue({});
  setStudyStatus.mockReset().mockResolvedValue({});
  refresh.mockReset();
});

describe("ProjectStatusToggle", () => {
  it("lets the owner complete an ongoing project, after asking", async () => {
    render(<ProjectStatusToggle project={project("ongoing")} canChange />);
    await userEvent.click(screen.getByRole("button", { name: /Status: Ongoing/ }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Mark BX-100 as completed?");
    expect(screen.getByRole("alertdialog")).toHaveTextContent(/its studies, specifications/);
    await userEvent.click(screen.getByRole("button", { name: "Mark as completed" }));
    await waitFor(() =>
      expect(setProjectStatus).toHaveBeenCalledWith({ projectId: "p1", data: { status: "completed" } }),
    );
    expect(refresh).toHaveBeenCalled();
  });

  it("re-opens a completed project", async () => {
    render(<ProjectStatusToggle project={project("completed")} canChange />);
    await userEvent.click(screen.getByRole("button", { name: /Status: Completed/ }));
    await userEvent.click(screen.getByRole("button", { name: "Re-open project" }));
    await waitFor(() =>
      expect(setProjectStatus).toHaveBeenCalledWith({ projectId: "p1", data: { status: "reopened" } }),
    );
  });

  it("is just the badge for anyone but the owner", () => {
    render(<ProjectStatusToggle project={project("reopened")} canChange={false} />);
    expect(screen.getByText("Re-opened")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("StudyStatusToggle", () => {
  it("lets the owner complete a study, saying what it locks", async () => {
    render(<StudyStatusToggle study={study("ongoing")} canChange />);
    await userEvent.click(screen.getByRole("button", { name: /Status: Ongoing/ }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Mark Study 1001 as completed?");
    expect(screen.getByRole("alertdialog")).toHaveTextContent(/its specifications, versions/);
    await userEvent.click(screen.getByRole("button", { name: "Mark as completed" }));
    await waitFor(() => expect(setStudyStatus).toHaveBeenCalledWith({ studyId: "s1", data: { status: "completed" } }));
  });

  it("re-opens a completed study", async () => {
    render(<StudyStatusToggle study={study("completed")} canChange />);
    await userEvent.click(screen.getByRole("button", { name: /Status: Completed/ }));
    await userEvent.click(screen.getByRole("button", { name: "Re-open study" }));
    await waitFor(() => expect(setStudyStatus).toHaveBeenCalledWith({ studyId: "s1", data: { status: "reopened" } }));
  });
});

describe("CompletedNotice", () => {
  it("says what's completed: the project first, else the study; nothing otherwise", () => {
    const { rerender } = render(<CompletedNotice project={project("completed")} study={study("completed")} />);
    expect(screen.getByRole("status")).toHaveTextContent("Project BX-100 is completed");
    expect(screen.getByRole("status")).toHaveTextContent("read-only");
    rerender(<CompletedNotice project={project("ongoing")} study={study("completed")} />);
    expect(screen.getByRole("status")).toHaveTextContent("Study 1001 is completed");
    rerender(<CompletedNotice project={project("reopened")} study={study("reopened")} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
