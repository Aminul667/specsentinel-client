import type { RowStatus } from "@/api/generated/models";

/** Each status has a fixed colour, reserved for it: picked row colours can't look like one. */
export const STATUSES: Record<RowStatus, { label: string; badge: string; edge: string; bar: string }> = {
  todo: { label: "To do", badge: "bg-muted text-muted-foreground", edge: "border-l-transparent", bar: "bg-muted" },
  in_progress: {
    label: "In progress",
    badge: "bg-status-review text-status-review-foreground",
    edge: "border-l-status-review-foreground",
    bar: "bg-status-review-foreground",
  },
  done: {
    label: "Done",
    badge: "bg-status-approved text-status-approved-foreground",
    edge: "border-l-status-approved-foreground",
    bar: "bg-status-approved-foreground",
  },
  blocked: {
    label: "Blocked",
    badge: "bg-status-changes text-status-changes-foreground",
    edge: "border-l-status-changes-foreground",
    bar: "bg-status-changes-foreground",
  },
};
export const STATUS_ORDER: RowStatus[] = ["todo", "in_progress", "done", "blocked"];

/**
 * The row colours' tints: presets by name (tokens --mark-<name> in globals.css, with dark-mode
 * shades), written out in full so Tailwind always includes them.
 */
const PRESET_TINTS: Record<string, string> = {
  sky: "bg-mark-sky/20",
  blue: "bg-mark-blue/20",
  indigo: "bg-mark-indigo/20",
  violet: "bg-mark-violet/20",
  purple: "bg-mark-purple/20",
  fuchsia: "bg-mark-fuchsia/20",
  pink: "bg-mark-pink/20",
  cyan: "bg-mark-cyan/20",
  teal: "bg-mark-teal/20",
  plum: "bg-mark-plum/20",
};

/**
 * How a coloured row looks: a light tint of its colour (readable text on it in both themes).
 * A preset through its class; a custom "#rrggbb" through an inline style.
 */
export function rowTint(color: string | null | undefined): { className?: string; style?: React.CSSProperties } {
  if (!color) return {};
  const preset = PRESET_TINTS[color];
  if (preset) return { className: preset };
  return { style: { backgroundColor: `color-mix(in oklab, ${color} 20%, transparent)` } };
}

/**
 * The rows selected after a click: alone, toggles one; with Shift, selects the range from the
 * last clicked row.
 */
export function nextSelection(
  selected: Set<string>,
  order: string[],
  clicked: string,
  anchor: string | null,
  shift: boolean,
): Set<string> {
  const next = new Set(selected);
  if (shift && anchor && order.includes(anchor)) {
    const [from, to] = [order.indexOf(anchor), order.indexOf(clicked)].sort((a, b) => a - b) as [number, number];
    for (const id of order.slice(from, to + 1)) next.add(id);
    return next;
  }
  if (next.has(clicked)) next.delete(clicked);
  else next.add(clicked);
  return next;
}
