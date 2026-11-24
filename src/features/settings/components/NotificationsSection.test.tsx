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
    data: { mention: "digest", digestHours: 24 },
  }),
  useNotificationsUpdateNotificationSettings: () => ({ mutateAsync }),
}));

describe("NotificationsSection", () => {
  it("chooses how mentions are emailed, and how often the digest comes", async () => {
    render(<NotificationsSection />);
    expect(screen.getByRole("radio", { name: /In a digest/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: /Once a day/ })).toBeChecked();

    await userEvent.click(screen.getByRole("radio", { name: /Every 4 hours/ }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(mutateAsync).toHaveBeenLastCalledWith({ data: { mention: "digest", digestHours: 4 } });

    // The interval only matters for the digest
    await userEvent.click(screen.getByRole("radio", { name: /Immediately/ }));
    expect(screen.queryByRole("radio", { name: /Every hour/ })).not.toBeInTheDocument();
  });
});
