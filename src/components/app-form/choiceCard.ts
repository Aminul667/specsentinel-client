import { cn } from "@/lib/utils";

/** A selectable option card (radio or checkbox inside), highlighted while checked. */
export function choiceCardClass(disabled = false) {
  return cn(
    "flex items-start gap-3 rounded-lg border p-3 transition-colors",
    "has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent",
    disabled ? "cursor-not-allowed opacity-60" : "hover:bg-muted",
  );
}
