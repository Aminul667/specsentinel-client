"use client";

import { useEffect, useState } from "react";

import { useMe } from "@/features/auth/hooks/useMe";
import { firstNameOf } from "@/lib/format";

// Each part of the day has its colour (tokens in globals.css): amber, teal, indigo
const GREETINGS = {
  morning: { text: "Good morning", className: "text-greeting-morning" },
  afternoon: { text: "Good afternoon", className: "text-greeting-afternoon" },
  evening: { text: "Good evening", className: "text-greeting-evening" },
};

/** Morning before noon, afternoon until 5 pm, then evening: the greeting and its colour. */
export function greetingFor(hour: number): { text: string; className: string } {
  if (hour < 12) return GREETINGS.morning;
  if (hour < 17) return GREETINGS.afternoon;
  return GREETINGS.evening;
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

  const greeting = now ? greetingFor(now.getHours()) : null;
  return (
    <div className="hidden min-w-44 text-right leading-tight md:grid" aria-live="off">
      <span className="truncate text-sm font-medium">
        {greeting ? <span className={greeting.className}>{greeting.text}</span> : " "}
        {greeting && me ? `, ${firstNameOf(me.name)}` : ""}
      </span>
      <time
        className="text-xs text-muted-foreground tabular-nums"
        dateTime={now?.toISOString()}
        suppressHydrationWarning
      >
        {now ? `${DATE.format(now)} · ${TIME.format(now)}` : " "}
      </time>
    </div>
  );
}
