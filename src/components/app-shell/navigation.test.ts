import { describe, expect, it } from "vitest";

import { APP_NAV, isNavItemActive, SETTINGS_PAGES, settingsHref } from "./navigation";

const settings = APP_NAV.flatMap((group) => group.items).find((item) => item.label === "Settings");

describe("Settings in the sidebar", () => {
  it("lists its pages as sub-items, each its own route", () => {
    expect(settings?.children).toEqual([
      { label: "Profile", href: "/settings/profile" },
      { label: "Password", href: "/settings/password" },
      { label: "Sign-in methods", href: "/settings/sign-in" },
      { label: "Mention emails", href: "/settings/mention-emails" },
    ]);
    expect(SETTINGS_PAGES.map((page) => settingsHref(page.slug))).toEqual(settings?.children?.map((c) => c.href));
  });

  it("stays highlighted on every settings page", () => {
    expect(settings && isNavItemActive(settings, "/settings")).toBe(true);
    expect(settings && isNavItemActive(settings, "/settings/password")).toBe(true);
    expect(settings && isNavItemActive(settings, "/projects")).toBe(false);
  });
});
