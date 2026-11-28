import { describe, expect, it } from "vitest";

import { nextStatus, statusChangeText } from "./status";

describe("project status", () => {
  it("completes an ongoing or re-opened project, and re-opens a completed one", () => {
    expect(nextStatus("ongoing")).toBe("completed");
    expect(nextStatus("completed")).toBe("reopened");
    expect(nextStatus("reopened")).toBe("completed");
  });

  it("asks before changing it, saying what it means", () => {
    expect(statusChangeText("BX-100", "completed")).toMatchObject({
      title: "Mark BX-100 as completed?",
      action: "Mark as completed",
    });
    expect(statusChangeText("BX-100", "completed").text).toContain("read-only");
    expect(statusChangeText("BX-100", "reopened")).toMatchObject({
      title: "Re-open BX-100?",
      action: "Re-open project",
    });
  });
});
