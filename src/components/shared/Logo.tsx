import Image from "next/image";
import Link from "next/link";

import logo from "@/assets/logo.png";
import { cn } from "@/lib/utils";

type LogoProps = {
  /** Show the "SpecSentinel" wordmark next to the mark. */
  withWordmark?: boolean;
  className?: string;
};

/** The SpecSentinel logo, linking to the home page. */
export function Logo({ withWordmark = true, className }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label="SpecSentinel home"
      className={cn(
        "flex items-center gap-2 rounded-md font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <Image src={logo} alt="" width={32} height={30} priority className="size-8 object-contain" />
      {withWordmark && (
        <span className="text-base">
          Spec<span className="text-primary">Sentinel</span>
        </span>
      )}
    </Link>
  );
}
