import { cn } from "@/lib/utils";
import { colorSwatch } from "../marks";

/** A small dot of a row or group colour (a preset's name or "#rrggbb"). Decorative. */
export function ColorDot({ color, className }: { color: string; className?: string }) {
  const swatch = colorSwatch(color);
  return (
    <span
      aria-hidden
      className={cn("size-3 shrink-0 rounded-full border", swatch.className, className)}
      style={swatch.style}
    />
  );
}
