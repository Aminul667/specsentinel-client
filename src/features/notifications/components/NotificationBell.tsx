"use client";

import { Bell, BellOff, CheckCheck, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  useNotificationsCountUnreadNotifications,
  useNotificationsListNotifications,
  useNotificationsMarkAllNotificationsRead,
  useNotificationsMarkNotificationRead,
} from "@/api/generated/endpoints/notifications/notifications";
import type { NotificationRead, NotificationsListNotificationsShow } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useRefreshNotifications } from "../hooks/useRefreshNotifications";

/** How often the unread count is checked while the app is open. */
const POLL_MS = 60_000;

/** The bell in the top bar: the unread count, and the latest notifications when opened. */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const unread = useNotificationsCountUnreadNotifications({ query: { refetchInterval: POLL_MS } }).data?.count ?? 0;
  const label = unread ? `Notifications, ${unread} unread` : "Notifications";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={label} title={label}>
          {/* The count sits on the bell's top-right corner, clear of the icon */}
          <span className="relative">
            <Bell className="size-5" aria-hidden />
            {unread > 0 && (
              <span
                aria-hidden
                className="absolute -top-2 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[0.625rem] leading-none font-semibold text-primary-foreground tabular-nums ring-2 ring-background"
              >
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label="Notifications" className="w-[min(24rem,calc(100vw-2rem))] p-0">
        {open && <NotificationList onClose={() => setOpen(false)} />}
      </PopoverContent>
    </Popover>
  );
}

function NotificationList({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [show, setShow] = useState<NotificationsListNotificationsShow>("all");
  const list = useNotificationsListNotifications({ show });
  const markRead = useNotificationsMarkNotificationRead();
  const markAll = useNotificationsMarkAllNotificationsRead();
  const refresh = useRefreshNotifications();

  const openItem = async (item: NotificationRead) => {
    onClose();
    router.push(safeRedirectPath(item.path, "/dashboard"));
    if (item.readAt) return;
    try {
      await markRead.mutateAsync({ notificationId: item.id });
      await refresh();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const unread = list.data?.unreadCount ?? 0;
  const total = list.data?.totalCount ?? 0;
  return (
    <div className="grid">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        {/* Both unticked: everything. Ticking one disables the other */}
        <div role="group" aria-label="Show only" className="flex items-center gap-4">
          <ShowOnly value="read" label="Read" count={total - unread} show={show} onChange={setShow} />
          <ShowOnly value="unread" label="Unread" count={unread} show={show} onChange={setShow} />
        </div>
        <Button
          variant="ghost"
          size="sm"
          disabled={unread === 0 || markAll.isPending}
          onClick={async () => {
            await markAll.mutateAsync();
            await refresh();
          }}
        >
          <CheckCheck aria-hidden />
          Mark all read
        </Button>
      </div>

      {list.isPending ? (
        <div className="grid gap-2 p-3" aria-busy="true" aria-label="Loading notifications">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : list.isError ? (
        <p role="alert" className="p-3 text-sm text-destructive">
          {getApiErrorMessage(list.error, "Couldn't load your notifications.")}
        </p>
      ) : list.data.items.length === 0 && show !== "all" ? (
        <p className="px-3 py-8 text-center text-sm text-muted-foreground">
          {show === "unread" ? "You've read everything." : "Nothing read yet."}
        </p>
      ) : list.data.items.length === 0 ? (
        <div className="grid justify-items-center gap-2 px-3 py-8 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-accent text-accent-foreground">
            <BellOff className="size-5" aria-hidden />
          </span>
          <p className="text-sm font-medium">Nothing yet</p>
          <p className="max-w-60 text-sm text-muted-foreground">
            Mentions, review requests, decisions and invitations show up here.
          </p>
        </div>
      ) : (
        <ul className="grid max-h-[min(28rem,70vh)] divide-y overflow-y-auto">
          {list.data.items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => void openItem(item)}
                className={cn(
                  "grid w-full gap-0.5 px-3 py-2.5 text-left outline-none hover:bg-muted focus-visible:bg-muted",
                  !item.readAt && "bg-accent/40",
                )}
              >
                <span className="flex items-start gap-2">
                  <span
                    className={cn("mt-1.5 size-2 shrink-0 rounded-full", item.readAt ? "bg-transparent" : "bg-primary")}
                    aria-hidden
                  />
                  <span className="grid min-w-0 gap-0.5">
                    <span className={cn("text-sm", !item.readAt && "font-medium")}>
                      {item.title}
                      {!item.readAt && <span className="sr-only"> (unread)</span>}
                    </span>
                    {item.body && <span className="line-clamp-2 text-sm text-muted-foreground">{item.body}</span>}
                    <span className="text-xs text-muted-foreground tabular-nums">{formatDateTime(item.createdAt)}</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
        <Button asChild variant="ghost" size="sm" onClick={onClose}>
          <Link href="/settings/mention-emails">
            <Settings aria-hidden />
            Mention emails
          </Link>
        </Button>
        <p className="text-sm font-medium text-muted-foreground">
          Notifications <Count value={total} />
        </p>
      </div>
    </div>
  );
}

type ShowOnlyProps = {
  value: "read" | "unread";
  label: string;
  count: number;
  show: NotificationsListNotificationsShow;
  onChange: (show: NotificationsListNotificationsShow) => void;
};

/** "Show only read" or "only unread": unticking it shows everything again. */
function ShowOnly({ value, label, count, show, onChange }: ShowOnlyProps) {
  const id = `notifications-only-${value}`;
  const disabled = show !== "all" && show !== value;
  return (
    <label htmlFor={id} className={cn("flex items-center gap-2 text-sm", disabled && "opacity-50")}>
      <Checkbox
        id={id}
        checked={show === value}
        disabled={disabled}
        onCheckedChange={(checked) => onChange(checked === true ? value : "all")}
      />
      {label}
      <Count value={count} />
    </label>
  );
}

/** "(3)" after a label. */
function Count({ value }: { value: number }) {
  return <span className="text-muted-foreground tabular-nums">({value})</span>;
}
