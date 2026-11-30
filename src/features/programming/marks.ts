import type { RowStatus } from "@/api/generated/models";

/**
 * Each status has one fixed colour, reserved for it (picked row colours can't look like one): its
 * badge's text colour, also used for the row's edge, the status icon by its number (`icon`) and
 * the progress bar.
 */
export const STATUSES: Record<RowStatus, { label: string; badge: string; edge: string; icon: string; bar: string }> = {
  todo: {
    label: "To do",
    badge: "bg-muted text-muted-foreground",
    edge: "border-l-transparent",
    icon: "text-muted-foreground",
    bar: "bg-muted",
  },
  in_progress: {
    label: "In progress",
    badge: "bg-status-review text-status-review-foreground",
    edge: "border-l-status-review-foreground",
    icon: "text-status-review-foreground",
    bar: "bg-status-review-foreground",
  },
  done: {
    label: "Done",
    badge: "bg-status-approved text-status-approved-foreground",
    edge: "border-l-status-approved-foreground",
    icon: "text-status-approved-foreground",
    bar: "bg-status-approved-foreground",
  },
  blocked: {
    label: "Blocked",
    badge: "bg-status-changes text-status-changes-foreground",
    edge: "border-l-status-changes-foreground",
    icon: "text-status-changes-foreground",
    bar: "bg-status-changes-foreground",
  },
};
export const STATUS_ORDER: RowStatus[] = ["todo", "in_progress", "done", "blocked"];

/**
 * The preset colours (tokens --mark-<name> in globals.css, lighter in the dark theme) and their
 * swatch classes, written out in full so Tailwind always includes them.
 */
export const PRESETS = {
  sky: "bg-mark-sky",
  blue: "bg-mark-blue",
  indigo: "bg-mark-indigo",
  violet: "bg-mark-violet",
  purple: "bg-mark-purple",
  fuchsia: "bg-mark-fuchsia",
  pink: "bg-mark-pink",
  cyan: "bg-mark-cyan",
  teal: "bg-mark-teal",
  plum: "bg-mark-plum",
  red: "bg-mark-red",
  orange: "bg-mark-orange",
  yellow: "bg-mark-yellow",
  seagreen: "bg-mark-seagreen",
  cerulean: "bg-mark-cerulean",
  olive: "bg-mark-olive",
  steel: "bg-mark-steel",
  azure: "bg-mark-azure",
  maroon: "bg-mark-maroon",
  denim: "bg-mark-denim",
} as const;
type PresetColor = keyof typeof PRESETS;
export const PRESET_COLORS = Object.keys(PRESETS) as PresetColor[];

const isPreset = (color: string): color is PresetColor => color in PRESETS;

/** A coloured row: its colour at 20% on white, with dark text, the same in both themes. */
const ROW_TINT = "bg-[color-mix(in_oklab,var(--row-tint)_20%,var(--mark-paper))] text-(--mark-ink)";

/**
 * How a coloured row looks: a light tint of its colour as picked (--mark-<name>-picked, which no
 * theme changes), so the row is the same in both themes. The colour goes in the --row-tint
 * variable; the class mixes it.
 */
export function rowTint(color: string | null | undefined): { className?: string; style?: React.CSSProperties } {
  if (!color) return {};
  const picked = isPreset(color) ? `var(--mark-${color}-picked)` : color;
  return { className: ROW_TINT, style: { "--row-tint": picked } as React.CSSProperties };
}

/** A colour shown in full (a swatch, a group's dot): a preset through its class, a custom one by style. */
export function colorSwatch(color: string): { className?: string; style?: React.CSSProperties } {
  return isPreset(color) ? { className: PRESETS[color] } : { style: { backgroundColor: color } };
}

/** The exact colour picked, for CSS: a preset's token, or the custom "#rrggbb" itself. */
export function colorValue(color: string): string {
  return isPreset(color) ? `var(--mark-${color})` : color;
}

/** Hue (0-360), saturation and lightness (0-1) of "#rrggbb". */
function hsl(hex: string): { h: number; s: number; l: number } {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

/**
 * Why a custom colour can't be used (it would look like a status's colour), or null if it can:
 * greys (To do), ambers (In progress), greens (Done) and reds (Blocked) are reserved.
 */
export function reservedColorReason(hex: string): string | null {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return "Pick a colour.";
  const { h, s, l } = hsl(hex);
  const near = (label: string) => `Too close to ${label}'s colour: pick another.`;
  if (s < 0.18 || l < 0.12 || l > 0.93) return near("To do");
  if (h >= 345 || h < 20) return near("Blocked");
  if (h >= 30 && h < 65) return near("In progress");
  if (h >= 85 && h < 170) return near("Done");
  return null;
}

/** The value all the given ones share, or null when they differ (or there are none). */
export function shared<T>(values: T[]): T | null {
  return values.length > 0 && values.every((value) => value === values[0]) ? values[0]! : null;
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
