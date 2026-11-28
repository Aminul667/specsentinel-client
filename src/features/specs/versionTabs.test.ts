import { describe, expect, it } from "vitest";

import { currentTab, tabQuery, tabUnavailableReason } from "./versionTabs";

describe("version tabs", () => {
  it("open the tab named in the URL, or the specification", () => {
    expect(currentTab(null, false)).toBe("specification");
    expect(currentTab("datasets", false)).toBe("datasets");
    expect(currentTab("reviews", true)).toBe("reviews");
    expect(currentTab("nonsense", true)).toBe("specification");
  });

  it("have programmers on approved versions only", () => {
    expect(currentTab("programmers", true)).toBe("programmers");
    expect(currentTab("programmers", false)).toBe("specification");
    expect(tabUnavailableReason("programmers", false)).toBe("Only approved versions have programmers");
    expect(tabUnavailableReason("programmers", true)).toBeNull();
    expect(tabUnavailableReason("datasets", false)).toBeNull();
  });

  it("keep the URL clean for the first tab", () => {
    expect(tabQuery("specification")).toBe("");
    expect(tabQuery("programmers")).toBe("?tab=programmers");
  });
});
