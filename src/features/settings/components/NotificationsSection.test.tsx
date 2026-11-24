import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { NotificationsSection } from "./NotificationsSection";

const mutateAsync = vi.fn(async ({ data }) => data);
vi.mock("@/features/notifications/hooks/useRefreshNotifications", () => ({
  useRefreshNotifications: () => vi.fn(),
}));
vi.mock("@/api/generated/endpoints/notifications/notifications", () => ({
  useNotificationsGetNotificationSettings: () => ({
    isPending: false,
    isError: false,
    data: { mention: "digest", reviewRequested: "immediately", reviewDecided: "immediately", digestHours: 24 },
  }),
  useNotificationsUpdateNotificationSettings: () => ({ mutateAsync }),
}));

describe("NotificationsSection", () => {
  it("shows the current choices and saves new ones", async () => {
    render(<NotificationsSection />);
    expect(screen.getByRole("radio", { name: "In a digest: Someone @mentions me" })).toBeChecked();
    expect(screen.getByRole("radio", { name: /Once a day/ })).toBeChecked();

    await userEvent.click(screen.getByRole("radio", { name: "Never: I'm asked to review a version" }));
    await userEvent.click(screen.getByRole("radio", { name: /Every 4 hours/ }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(mutateAsync).toHaveBeenCalledWith({
      data: { mention: "digest", reviewRequested: "never", reviewDecided: "immediately", digestHours: 4 },
    });
  });
});
