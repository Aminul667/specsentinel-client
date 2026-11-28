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
 * The preset row colours (tokens --mark-<name> in globals.css, with dark-mode shades): a swatch
 * for the menu and a row's tint, written out in full so Tailwind always includes them.
 */
export const PRESETS = {
  sky: { swatch: "bg-mark-sky", tint: "bg-mark-sky/20" },
  blue: { swatch: "bg-mark-blue", tint: "bg-mark-blue/20" },
  indigo: { swatch: "bg-mark-indigo", tint: "bg-mark-indigo/20" },
  violet: { swatch: "bg-mark-violet", tint: "bg-mark-violet/20" },
  purple: { swatch: "bg-mark-purple", tint: "bg-mark-purple/20" },
  fuchsia: { swatch: "bg-mark-fuchsia", tint: "bg-mark-fuchsia/20" },
  pink: { swatch: "bg-mark-pink", tint: "bg-mark-pink/20" },
  cyan: { swatch: "bg-mark-cyan", tint: "bg-mark-cyan/20" },
  teal: { swatch: "bg-mark-teal", tint: "bg-mark-teal/20" },
  plum: { swatch: "bg-mark-plum", tint: "bg-mark-plum/20" },
  lagoon: { swatch: "bg-mark-lagoon", tint: "bg-mark-lagoon/20" },
  ocean: { swatch: "bg-mark-ocean", tint: "bg-mark-ocean/20" },
  denim: { swatch: "bg-mark-denim", tint: "bg-mark-denim/20" },
  cobalt: { swatch: "bg-mark-cobalt", tint: "bg-mark-cobalt/20" },
  navy: { swatch: "bg-mark-navy", tint: "bg-mark-navy/20" },
  royal: { swatch: "bg-mark-royal", tint: "bg-mark-royal/20" },
  amethyst: { swatch: "bg-mark-amethyst", tint: "bg-mark-amethyst/20" },
  grape: { swatch: "bg-mark-grape", tint: "bg-mark-grape/20" },
  orchid: { swatch: "bg-mark-orchid", tint: "bg-mark-orchid/20" },
  magenta: { swatch: "bg-mark-magenta", tint: "bg-mark-magenta/20" },
} as const;
type PresetColor = keyof typeof PRESETS;
export const PRESET_COLORS = Object.keys(PRESETS) as PresetColor[];
/** The presets in the pickers' two rows: soft, then bold (deep and saturated). */
export const PRESET_ROWS: { label: string; colors: PresetColor[] }[] = [
  { label: "Soft", colors: PRESET_COLORS.slice(0, 10) },
  { label: "Bold", colors: PRESET_COLORS.slice(10) },
];

const isPreset = (color: string): color is PresetColor => color in PRESETS;

/**
 * How a coloured row looks: a light tint of its colour (readable text on it in both themes).
 * A preset through its class; a custom "#rrggbb" through an inline style.
 */
export function rowTint(color: string | null | undefined): { className?: string; style?: React.CSSProperties } {
  if (!color) return {};
  if (isPreset(color)) return { className: PRESETS[color].tint };
  return { style: { backgroundColor: `color-mix(in oklab, ${color} 20%, transparent)` } };
}

/** A colour shown in full (a swatch, a group's dot): a preset through its class, a custom one by style. */
export function colorSwatch(color: string): { className?: string; style?: React.CSSProperties } {
  return isPreset(color) ? { className: PRESETS[color].swatch } : { style: { backgroundColor: color } };
}

/**
 * A group's heading colours: the line in the colour itself, the name in a shade of it mixed with
 * the text colour, so it stays readable on the page in both themes (and still clearly matches).
 */
export function headingColors(color: string): { line: React.CSSProperties; text: React.CSSProperties } {
  const value = isPreset(color) ? `var(--mark-${color})` : color;
  return {
    line: { borderColor: value },
    text: { color: `color-mix(in oklab, ${value} 65%, var(--foreground))` },
  };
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
