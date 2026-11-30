"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useNotificationsMarkNotificationRead } from "@/api/generated/endpoints/notifications/notifications";
import type { NotificationRead } from "@/api/generated/models";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useRefreshNotifications } from "../hooks/useRefreshNotifications";

/** Opening a notification: go to its page, and mark it read. */
export function useOpenNotification() {
  const router = useRouter();
  const markRead = useNotificationsMarkNotificationRead();
  const refresh = useRefreshNotifications();

  return async (item: NotificationRead) => {
    router.push(safeRedirectPath(item.path, "/dashboard"));
    if (item.readAt) return;
    try {
      await markRead.mutateAsync({ notificationId: item.id });
      await refresh();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };
}

/** One notification in a list: a dot while unread, its title, text and time. */
export function NotificationRow({ item, onOpen }: { item: NotificationRead; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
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
  );
}
