import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SpecColumn, SpecVersionRead, ThreadRead } from "@/api/generated/models";
import { CommentMarker } from "./CommentMarker";
import { CommentsPanel } from "./CommentsPanel";

const BEN_ID = "6f1c2b9e-3a1d-4c8e-9b7a-2d5e8f0a1b3c";
const actions = {
  start: vi.fn(),
  reply: vi.fn(),
  edit: vi.fn(),
  setResolved: vi.fn(),
  settling: false,
  people: [
    { userId: "rev", name: "Rev", email: "rev@example.com" },
    { userId: BEN_ID, name: "Ben Lee", email: "ben@example.com" },
  ],
};
vi.mock("../useThreadActions", () => ({ useThreadActions: () => actions }));
vi.mock("@/features/auth/hooks/useMe", () => ({ useMe: () => ({ data: { id: "rev" } }) }));

const person = (userId: string, name: string) => ({ userId, name, email: `${userId}@example.com` });

function thread(id: string, overrides: Partial<ThreadRead> = {}): ThreadRead {
  return {
    id,
    rowId: "r1",
    columnId: "der",
    createdAt: "2026-11-23T10:00:00Z",
    resolvedAt: null,
    resolvedBy: null,
    comments: [
      {
        id: `${id}-1`,
        author: person("rev", "Rev"),
        body: "Check EVID",
        createdAt: "2026-11-23T10:00:00Z",
        editedAt: null,
      },
    ],
    ...overrides,
  };
}

function version(permissions: string[]): SpecVersionRead {
  return {
    number: 1,
    label: "SPEC-1001-PPK-v1",
    status: "in_review",
    permissions,
    columns: [
      { id: "var", name: "Variable" },
      { id: "der", name: "Derivation" },
    ] as SpecColumn[],
    rows: [{ id: "r1", values: { var: "EVID" } }],
  } as unknown as SpecVersionRead;
}

const threads = [
  thread("a"),
  thread("b", { columnId: null, resolvedAt: "2026-11-23T11:00:00Z", resolvedBy: person("ann", "Ann") }),
];

describe("CommentsPanel", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists open threads, filters, and jumps to a cell", async () => {
    const onTargetChange = vi.fn();
    render(
      <CommentsPanel
        specId="s1"
        version={version(["view", "comment"])}
        threads={threads}
        open
        onOpenChange={vi.fn()}
        target={null}
        onTargetChange={onTargetChange}
      />,
    );
    const panel = screen.getByRole("dialog");
    expect(within(panel).getAllByRole("article")).toHaveLength(1);
    await userEvent.click(within(panel).getByRole("button", { name: /Resolved/ }));
    expect(within(panel).getByText("Resolved by Ann")).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole("button", { name: /All/ }));
    expect(within(panel).getAllByRole("article")).toHaveLength(2);
    await userEvent.click(within(panel).getByRole("button", { name: "Row 1 (EVID) · Derivation" }));
    expect(onTargetChange).toHaveBeenCalledWith({ rowId: "r1", columnId: "der" });
  });

  it("starts a thread on the selected cell, and lets authors edit their own", async () => {
    render(
      <CommentsPanel
        specId="s1"
        version={version(["view", "comment"])}
        threads={threads}
        open
        onOpenChange={vi.fn()}
        target={{ rowId: "r1", columnId: "der" }}
        onTargetChange={vi.fn()}
      />,
    );
    const panel = screen.getByRole("dialog");
    expect(within(panel).getByRole("button", { name: "Edit your comment" })).toBeInTheDocument();
    await userEvent.type(within(panel).getByLabelText("New thread"), "Units?");
    await userEvent.click(within(panel).getByRole("button", { name: "Comment" }));
    expect(actions.start).toHaveBeenCalledWith({ rowId: "r1", columnId: "der" }, { body: "Units?", mentionIds: [] });
  });

  it("is read-only for viewers", () => {
    render(
      <CommentsPanel
        specId="s1"
        version={version(["view"])}
        threads={threads}
        open
        onOpenChange={vi.fn()}
        target={{ rowId: "r1", columnId: "der" }}
        onTargetChange={vi.fn()}
      />,
    );
    const panel = screen.getByRole("dialog");
    expect(within(panel).getByText("Check EVID")).toBeInTheDocument();
    for (const name of ["Reply", "Resolve", "Comment", "Edit your comment"]) {
      expect(within(panel).queryByRole("button", { name })).not.toBeInTheDocument();
    }
  });
});

describe("CommentMarker", () => {
  it("shows open threads, and offers a comment only to those who can", () => {
    const { rerender, container } = render(
      <CommentMarker counts={{ open: 2, total: 3 }} canComment={false} label="Row 1" onOpen={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "2 open comments on Row 1" })).toHaveClass("bg-status-changes");
    rerender(<CommentMarker counts={{ open: 0, total: 2 }} canComment label="Row 1" onOpen={vi.fn()} />);
    expect(screen.getByRole("button", { name: "All comments resolved on Row 1" })).toHaveClass("bg-info");
    rerender(<CommentMarker counts={undefined} canComment label="Row 1" onOpen={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Comment on Row 1" })).toBeInTheDocument();
    rerender(<CommentMarker counts={undefined} canComment={false} label="Row 1" onOpen={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("CommentMarker in an editable cell", () => {
  it("opens the comments without starting to edit the cell", async () => {
    const onOpen = vi.fn();
    const startEditing = vi.fn();
    render(
      <div onClick={startEditing} onKeyDown={startEditing}>
        <CommentMarker counts={{ open: 1, total: 1 }} canComment label="Row 1 · Derivation" onOpen={onOpen} />
      </div>,
    );
    const marker = screen.getByRole("button", { name: "1 open comment on Row 1 · Derivation" });
    await userEvent.click(marker);
    await userEvent.keyboard("{Enter}");
    expect(onOpen).toHaveBeenCalled();
    expect(startEditing).not.toHaveBeenCalled();
  });
});

describe("CommentsPanel beside the table", () => {
  it("leaves the page visible and stays open when clicking on it", async () => {
    const onOpenChange = vi.fn();
    render(
      <>
        <button>A cell</button>
        <CommentsPanel
          specId="s1"
          version={version(["view", "comment"])}
          threads={threads}
          open
          onOpenChange={onOpenChange}
          target={null}
          onTargetChange={vi.fn()}
        />
      </>,
    );
    expect(document.querySelector('[data-slot="sheet-overlay"]')).toBeNull();
    // Wider than the Sheet's own default (its width classes are replaced, not just added to)
    const panel = screen.getByRole("dialog");
    expect(panel).toHaveClass("data-[side=right]:sm:max-w-lg", "data-[side=right]:w-full");
    expect(panel).not.toHaveClass("data-[side=right]:sm:max-w-sm");
    expect(panel).not.toHaveClass("data-[side=right]:w-3/4");
    await userEvent.click(screen.getByRole("button", { name: "A cell" }));
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("@mentions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("picks people from the list and sends who's still mentioned", async () => {
    render(
      <CommentsPanel
        specId="s1"
        version={version(["view", "comment"])}
        threads={[]}
        open
        onOpenChange={vi.fn()}
        target={{ rowId: "r1", columnId: "der" }}
        onTargetChange={vi.fn()}
      />,
    );
    const field = screen.getByRole("combobox", { name: "Comment" });
    await userEvent.type(field, "Ask @le");
    expect(screen.getByRole("listbox", { name: "People to mention" })).toBeInTheDocument();
    await userEvent.keyboard("{Enter}");
    expect(field).toHaveValue("Ask @Ben Lee ");
    await userEvent.type(field, "about units");
    await userEvent.click(screen.getByRole("button", { name: "Comment" }));
    expect(actions.start).toHaveBeenCalledWith(
      { rowId: "r1", columnId: "der" },
      { body: "Ask @Ben Lee about units", mentionIds: [BEN_ID] },
    );
  });

  it("shows mentions in a comment", () => {
    const mentioning = thread("m", {
      comments: [
        {
          id: "m-1",
          author: person("ann", "Ann"),
          body: "@Rev please check",
          createdAt: "2026-11-23T10:00:00Z",
          editedAt: null,
          mentions: [person("rev", "Rev")],
        },
      ],
    });
    render(
      <CommentsPanel
        specId="s1"
        version={version(["view"])}
        threads={[mentioning]}
        open
        onOpenChange={vi.fn()}
        target={{ rowId: "r1", columnId: "der" }}
        onTargetChange={vi.fn()}
      />,
    );
    expect(screen.getByText("@Rev")).toHaveAttribute("title", "rev@example.com");
  });
});
