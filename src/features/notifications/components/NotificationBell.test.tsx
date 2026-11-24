import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NotificationRead } from "@/api/generated/models";
import { NotificationBell } from "./NotificationBell";

const push = vi.fn();
const markRead = vi.fn();
const markAll = vi.fn();
let unread = 0;
let items: NotificationRead[] = [];

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../hooks/useRefreshNotifications", () => ({ useRefreshNotifications: () => vi.fn() }));
vi.mock("@/api/generated/endpoints/notifications/notifications", () => ({
  useNotificationsCountUnreadNotifications: () => ({ data: { count: unread } }),
  useNotificationsListNotifications: () => ({
    isPending: false,
    isError: false,
    data: { items, unreadCount: unread },
  }),
  useNotificationsMarkNotificationRead: () => ({ mutateAsync: markRead }),
  useNotificationsMarkAllNotificationsRead: () => ({ mutateAsync: markAll, isPending: false }),
}));

const notification = (overrides: Partial<NotificationRead> = {}): NotificationRead => ({
  id: "n1",
  kind: "mention",
  title: "Ann mentioned you on SPEC-1001-PPK-v2",
  body: "@Ben is 4 right?",
  path: "/specs/s1/versions/2?thread=t1",
  actor: "Ann",
  createdAt: "2026-11-24T10:00:00Z",
  readAt: null,
  ...overrides,
});

describe("NotificationBell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    unread = 0;
    items = [];
  });

  it("shows how many are unread", () => {
    unread = 3;
    render(<NotificationBell />);
    expect(screen.getByRole("button", { name: "Notifications, 3 unread" })).toHaveTextContent("3");
  });

  it("opens a notification's page and marks it read", async () => {
    unread = 1;
    items = [
      notification(),
      notification({ id: "n2", title: "Rev approved SPEC-1001-PPK-v1", body: null, readAt: "x" }),
    ];
    render(<NotificationBell />);
    await userEvent.click(screen.getByRole("button", { name: /Notifications/ }));
    expect(screen.getByText("@Ben is 4 right?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Ann mentioned you/ }));
    expect(push).toHaveBeenCalledWith("/specs/s1/versions/2?thread=t1");
    expect(markRead).toHaveBeenCalledWith({ notificationId: "n1" });
  });

  it("marks everything read, and says when there's nothing", async () => {
    render(<NotificationBell />);
    await userEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark all read" })).toBeDisabled();
  });
});
