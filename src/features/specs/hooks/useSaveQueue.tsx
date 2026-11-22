"use client";

import { type QueryKey, useQueryClient } from "@tanstack/react-query";
import { Check, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import type { RowSaved, SpecVersionRead } from "@/api/generated/models";
import { useRefreshProjectData } from "@/features/projects/hooks/useRefreshProjectData";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";

/** How often to look for other people's changes while the table is open. */
const LIVE_REFRESH_MS = 15_000;

/**
 * Saves for one specification version, one request at a time and in order; each response
 * (the version as it now is) replaces the cached one. While nothing is being saved or
 * edited (`paused` false), the version is reloaded every 15 s and when the tab regains
 * focus, so other people's changes show up.
 */
export function useSaveQueue(versionKey: QueryKey, paused: boolean) {
  const queryClient = useQueryClient();
  const refreshLists = useRefreshProjectData();
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const [inFlight, setInFlight] = useState(0);
  const [failed, setFailed] = useState(false);

  /**
   * Run a save after the ones before it. Its result goes into the cached version: the
   * version itself, or for a cell save (RowSaved) just that row and the new revision.
   */
  function enqueue<T extends SpecVersionRead | RowSaved>(task: () => Promise<T>): Promise<T> {
    setInFlight((count) => count + 1);
    const result = chain.current
      .then(async () => {
        // A reload started before this save could land after it with older data
        await queryClient.cancelQueries({ queryKey: versionKey });
        return task();
      })
      .then((saved) => {
        queryClient.setQueryData<SpecVersionRead>(versionKey, (current) => withSaved(current, saved));
        setFailed(false);
        return saved;
      });
    chain.current = result.catch(() => undefined);
    void result.catch(() => setFailed(true)).finally(() => setInFlight((count) => count - 1));
    return result;
  }

  /** Save, then refresh the lists that show counts; errors become a toast. Null on failure. */
  async function run(task: () => Promise<SpecVersionRead>, done?: string) {
    try {
      const saved = await enqueue(task);
      if (done) toast.success(done);
      void refreshLists();
      return saved;
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      return null;
    }
  }

  /** The newest version seen (the cache is updated by every save). */
  const latest = () => queryClient.getQueryData<SpecVersionRead>(versionKey);

  // Live refresh: only while idle, so nothing changes under a cell being typed in
  const idle = !paused && inFlight === 0;
  useEffect(() => {
    if (!idle) return;
    const reload = () => void queryClient.invalidateQueries({ queryKey: versionKey, exact: true });
    const timer = setInterval(reload, LIVE_REFRESH_MS);
    const onVisible = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // versionKey is a new array each render; its content is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idle, queryClient, JSON.stringify(versionKey)]);

  return { enqueue, run, latest, inFlight, failed };
}

/** The cached version after a save: the saved version, or the old one with the saved row merged in. */
function withSaved(current: SpecVersionRead | undefined, saved: SpecVersionRead | RowSaved) {
  if (!("row" in saved)) return saved;
  if (!current) return current;
  return {
    ...current,
    revision: saved.revision,
    updatedAt: saved.updatedAt,
    rows: current.rows.map((row) => (row.id === saved.row.id ? saved.row : row)),
  };
}

/** "Saving…" / "Couldn't save the last change" / "All changes saved". */
export function SaveStatus({ inFlight, failed }: { inFlight: number; failed: boolean }) {
  if (inFlight > 0) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
        Saving…
      </span>
    );
  }
  if (failed) {
    return (
      <span className="text-xs text-destructive" role="alert">
        Couldn&apos;t save the last change
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
      <Check className="size-3.5" aria-hidden />
      All changes saved
    </span>
  );
}
