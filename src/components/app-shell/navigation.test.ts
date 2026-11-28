import { describe, expect, it } from "vitest";

import { APP_NAV, isNavItemActive, SETTINGS_SECTIONS } from "./navigation";

const settings = APP_NAV.flatMap((group) => group.items).find((item) => item.label === "Settings");

describe("Settings in the sidebar", () => {
  it("lists its sections as sub-items, each linking to its part of the page", () => {
    expect(settings?.children).toEqual([
      { label: "Profile", href: "/settings#profile" },
      { label: "Password", href: "/settings#password" },
      { label: "Sign-in methods", href: "/settings#sign-in" },
      { label: "Mention emails", href: "/settings#notifications" },
    ]);
    expect(SETTINGS_SECTIONS.map((section) => section.id)).toEqual(["profile", "password", "sign-in", "notifications"]);
  });

  it("stays highlighted on the settings page", () => {
    expect(settings && isNavItemActive(settings, "/settings")).toBe(true);
    expect(settings && isNavItemActive(settings, "/projects")).toBe(false);
  });
});
