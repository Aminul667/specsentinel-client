"use client";

import { useMemo, useState } from "react";

import { useCommentsListThreads } from "@/api/generated/endpoints/comments/comments";
import type { SpecVersionRead } from "@/api/generated/models";
import { CommentsPanel, ROOM_FOR_PANEL } from "./components/CommentsPanel";
import { type CommentTarget, countByTarget, isOpen } from "./threads";

/**
 * A version's comments for a page showing its table (the version page, the editor): the
 * threads, counts per cell and row, and the side panel with what opens it.
 * Render `panel` once on the page.
 */
export function useVersionComments(version: SpecVersionRead) {
  const specId = version.spec.id;
  const threads = useCommentsListThreads(specId, version.number).data;
  const [state, setState] = useState<{ open: boolean; target: CommentTarget | null }>({
    open: false,
    target: null,
  });
  const counts = useMemo(() => countByTarget(threads ?? []), [threads]);
  /** Open the panel on a cell or row, or (null) on every thread. */
  const openPanel = (target: CommentTarget | null) => setState({ open: true, target });

  return {
    counts,
    openThreads: (threads ?? []).filter(isOpen).length,
    canComment: version.permissions.includes("comment"),
    /** The cell or row the open panel shows (to highlight it). */
    selected: state.open ? state.target : null,
    openPanel,
    /** Class for the page's main column: room for the open panel beside it (none when closed). */
    roomForPanel: state.open ? ROOM_FOR_PANEL : undefined,
    panel: (
      <CommentsPanel
        specId={specId}
        version={version}
        threads={threads ?? []}
        open={state.open}
        onOpenChange={(open) => setState((current) => ({ ...current, open }))}
        target={state.target}
        onTargetChange={openPanel}
      />
    ),
  };
}
