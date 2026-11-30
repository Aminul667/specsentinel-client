/** What a profile photo can be (the server checks again, and squares and shrinks it). */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/** Why a picked file can't be a profile photo, or null if it can. */
export function imageProblem(file: { type: string; size: number }): string | null {
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) return "Use a JPEG, PNG or WebP image.";
  if (file.size > PHOTO_MAX_BYTES) return "The image is too large: up to 5 MB.";
  return null;
}
