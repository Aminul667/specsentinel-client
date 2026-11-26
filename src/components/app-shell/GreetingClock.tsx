"use client";

import { useEffect, useState } from "react";

import { useMe } from "@/features/auth/hooks/useMe";
import { firstNameOf } from "@/lib/format";

/** "Good morning" before noon, "Good afternoon" until 5 pm, then "Good evening". */
export function greetingFor(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// In the browser's own time zone and language; seconds shown, so it visibly ticks
const DATE = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const TIME = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** A greeting with the signed-in user's first name, and the local date and time, ticking every second. */
export function GreetingClock() {
  const me = useMe().data;
  // Set in the browser only (the time can't be known while prerendering)
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="hidden min-w-44 text-right leading-tight md:grid" aria-live="off">
      <span className="truncate text-sm font-medium">
        <span className="text-primary">{now ? greetingFor(now.getHours()) : "\u00a0"}</span>
        {now && me ? `, ${firstNameOf(me.name)}` : ""}
      </span>
      <time
        className="text-xs text-muted-foreground tabular-nums"
        dateTime={now?.toISOString()}
        suppressHydrationWarning
      >
        {now ? `${DATE.format(now)} · ${TIME.format(now)}` : "\u00a0"}
      </time>
    </div>
  );
}
