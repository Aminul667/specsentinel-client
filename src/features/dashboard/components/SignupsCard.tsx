"use client";

import { useAdminGetStats } from "@/api/generated/endpoints/admin/admin";
import type { DayCount } from "@/api/generated/models";
import { formatDay as day } from "@/lib/format";
import { CardLoadError, CardSkeleton, DashboardCard } from "./DashboardCard";

/** Sign-ups per day over the last 30 days (admins), from the same request as the platform numbers. */
export function SignupsCard() {
  const stats = useAdminGetStats();

  return (
    <DashboardCard title="Sign-ups" description="New accounts per day, the last 30 days.">
      {stats.isPending ? (
        <CardSkeleton rows={1} height="h-36" label="Loading sign-ups" />
      ) : stats.isError ? (
        <CardLoadError error={stats.error} what="sign-ups" />
      ) : (
        <SignupBars days={stats.data.signups} />
      )}
    </DashboardCard>
  );
}

/**
 * One bar per day, in the brand colour, rising from a baseline (days without sign-ups show
 * just the baseline). Hovering or focusing a bar shows its day and count; a table carries the
 * same numbers for screen readers.
 */
export function SignupBars({ days }: { days: DayCount[] }) {
  const highest = Math.max(1, ...days.map((entry) => entry.count));
  const total = days.reduce((sum, entry) => sum + entry.count, 0);

  return (
    <figure className="grid gap-2">
      <figcaption className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground tabular-nums">{total}</span> in 30 days · most in a day:{" "}
        <span className="tabular-nums">{highest === 1 && total === 0 ? 0 : highest}</span>
      </figcaption>
      <div className="flex h-36 items-end gap-0.5 border-b border-border" aria-hidden>
        {days.map((entry) => (
          <div
            key={entry.day}
            title={`${day(entry.day)}: ${entry.count}`}
            className="group relative flex h-full flex-1 items-end hover:bg-muted/60"
          >
            <div
              className="w-full rounded-t-lg bg-primary transition-opacity group-hover:opacity-80"
              style={{ height: `${(entry.count / highest) * 100}%` }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground tabular-nums" aria-hidden>
        <span>{days[0] && day(days[0].day)}</span>
        <span>{days.at(-1) && day(days.at(-1)!.day)}</span>
      </div>
      <table className="sr-only">
        <caption>Sign-ups per day</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Sign-ups</th>
          </tr>
        </thead>
        <tbody>
          {days.map((entry) => (
            <tr key={entry.day}>
              <td>{day(entry.day)}</td>
              <td>{entry.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
