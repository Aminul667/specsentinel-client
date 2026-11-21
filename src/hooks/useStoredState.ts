"use client";

import { useState } from "react";

/**
 * State remembered in this browser (localStorage) under `key`: for per-viewer conveniences
 * like a zoom level or a page width, never for data. Falls back to `initial` when storage
 * is empty, blocked or holds something `parse` rejects (return undefined to reject).
 * Only for components that render in the browser, as it reads storage on first render.
 */
export function useStoredState<T>(key: string, initial: T, parse: (stored: string) => T | undefined) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return initial;
    try {
      const stored = window.localStorage.getItem(key);
      return stored === null ? initial : (parse(stored) ?? initial);
    } catch {
      return initial; // storage blocked
    }
  });

  const update = (next: T) => {
    setValue(next);
    try {
      window.localStorage.setItem(key, String(next));
    } catch {
      // not remembered; fine
    }
  };

  return [value, update] as const;
}
