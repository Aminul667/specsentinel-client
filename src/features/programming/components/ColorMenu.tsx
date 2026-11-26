"use client";

import { Ban, Check, Palette } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { PRESET_COLORS, PRESETS, reservedColorReason } from "../marks";

type ColorMenuProps = {
  /** The selected rows' colour when they all share one. */
  current: string | null;
  disabled?: boolean;
  onPick: (color: string | null) => void;
};

/** Colour the selected rows: a preset, any custom colour (not a status's), or none. */
export function ColorMenu({ current, disabled, onPick }: ColorMenuProps) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState("");
  const [error, setError] = useState<string | null>(null);
  const customId = useId();

  const pick = (color: string | null) => {
    onPick(color);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled}>
          <Palette aria-hidden />
          Colour
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="grid w-64 gap-3">
        <div className="grid grid-cols-5 gap-2" role="group" aria-label="Preset colours">
          {PRESET_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={color}
              title={color}
              onClick={() => pick(color)}
              className={cn(
                "grid size-8 place-items-center rounded-md border outline-none focus-visible:ring-2 focus-visible:ring-ring",
                PRESETS[color].swatch,
              )}
            >
              {current === color && <Check className="size-4 text-background" aria-hidden />}
            </button>
          ))}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={customId}>Custom colour</Label>
          <div className="flex gap-2">
            <Input
              id={customId}
              type="color"
              onChange={(event) => {
                setCustom(event.target.value);
                setError(null);
              }}
              className="h-8 w-12 cursor-pointer p-1"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={() => {
                const reason = reservedColorReason(custom);
                if (reason) setError(reason);
                else pick(custom.toLowerCase());
              }}
            >
              Use this colour
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
          <p className="text-xs text-muted-foreground">Greys, ambers, greens and reds are kept for the statuses.</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn("justify-start", !current && "font-medium")}
          onClick={() => pick(null)}
        >
          <Ban aria-hidden />
          No colour
        </Button>
      </PopoverContent>
    </Popover>
  );
}
