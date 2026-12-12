import Image from "next/image";

import { SHOT_SIZE } from "@/features/guide/steps";

type ScreenshotProps = {
  /** The guide screenshot's name: public/images/guide/<shot>.jpg. */
  shot: string;
  alt: string;
  caption?: React.ReactNode;
};

/** One of the user guide's screenshots of the app (made by `pnpm guide:screenshots`). */
export function Screenshot({ shot, alt, caption }: ScreenshotProps) {
  return (
    <figure className="grid gap-3">
      <Image
        src={`/images/guide/${shot}.jpg`}
        alt={alt}
        width={SHOT_SIZE.width}
        height={SHOT_SIZE.height}
        sizes="(min-width: 1024px) 860px, 100vw"
        className="w-full rounded-xl border shadow-sm"
      />
      {caption && <figcaption className="text-sm text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}
