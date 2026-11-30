"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { useCommentsListThreads } from "@/api/generated/endpoints/comments/comments";
import type { SpecVersionRead } from "@/api/generated/models";
import { CommentsPanel, ROOM_FOR_PANEL } from "./components/CommentsPanel";
import { type CommentTarget, countByTarget, isOpen } from "./threads";

type PanelState = { open: boolean; target: CommentTarget | null };

/**
 * A version's comments for a page showing its table (the version page, the editor): the
 * threads, counts per cell and row, and the side panel with what opens it.
 * Render `panel` once on the page. A link with `?thread=<id>` (e.g. from a notification or a
 * mention email) opens the panel on that thread, and the table scrolls to its cell or row and
 * outlines it, until the panel is used; following another such link does it again. Reads the
 * URL: use inside <Suspense>.
 */
export function useVersionComments(version: SpecVersionRead) {
  const specId = version.spec.id;
  const threads = useCommentsListThreads(specId, version.number).data;
  // null until the panel is used: until then, a linked thread decides what it shows
  const [chosen, setChosen] = useState<PanelState | null>(null);
  const linkedId = useSearchParams().get("thread");
  // Another linked thread (a notification clicked while on this page): it decides again
  const [seenLinkedId, setSeenLinkedId] = useState(linkedId);
  if (linkedId !== seenLinkedId) {
    setSeenLinkedId(linkedId);
    setChosen(null);
  }
  const linked = chosen === null && linkedId ? threads?.find((thread) => thread.id === linkedId) : undefined;
  const state: PanelState =
    chosen ??
    (linked
      ? { open: true, target: { rowId: linked.rowId, columnId: linked.columnId } }
      : { open: false, target: null });

  const counts = useMemo(() => countByTarget(threads ?? []), [threads]);
  /** Open the panel on a cell or row, or (null) on every thread. */
  const openPanel = (target: CommentTarget | null) => setChosen({ open: true, target });

  return {
    counts,
    openThreads: (threads ?? []).filter(isOpen).length,
    canComment: version.permissions.includes("comment"),
    /** The cell or row the open panel shows (to highlight it). */
    selected: state.open ? state.target : null,
    /** The cell or row of a linked thread (`?thread=`): scrolled to and outlined. */
    linked: linked ? { rowId: linked.rowId, columnId: linked.columnId } : null,
    openPanel,
    /** Class for the page's main column: room for the open panel beside it (none when closed). */
    roomForPanel: state.open ? ROOM_FOR_PANEL : undefined,
    panel: (
      <CommentsPanel
        specId={specId}
        version={version}
        threads={threads ?? []}
        open={state.open}
        onOpenChange={(open) => setChosen({ ...state, open })}
        target={state.target}
        onTargetChange={openPanel}
        highlightedThreadId={linked?.id}
      />
    ),
  };
}
