import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

/** "Ann Lee" → "AL", "Ann" → "A". */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts.slice(0, 1);
  return letters.map((part) => part?.[0]?.toUpperCase() ?? "").join("") || "?";
}

const SIZES = {
  sm: "size-6 text-[0.625rem]",
  md: "size-8 text-xs",
  lg: "size-20 text-xl",
};

type UserAvatarProps = {
  user: { name: string; imageUrl?: string | null };
  size?: keyof typeof SIZES;
  className?: string;
};

/**
 * Someone's picture, or their initials when there's none (or it doesn't load).
 * Decorative: always shown next to their name.
 */
export function UserAvatar({ user, size = "md", className }: UserAvatarProps) {
  return (
    <Avatar aria-hidden className={cn(SIZES[size], className)}>
      {user.imageUrl && (
        // Google's pictures refuse requests that send a referrer
        <AvatarImage src={user.imageUrl} alt="" referrerPolicy="no-referrer" />
      )}
      <AvatarFallback>{initialsOf(user.name)}</AvatarFallback>
    </Avatar>
  );
}
