import { afterEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ NODE_ENV: "development" as string, NEXT_PUBLIC_API_URL: "http://localhost:8000" }));
vi.mock("@/env", () => ({ env }));

import DevPage from "./page";

describe("/dev", () => {
  afterEach(() => {
    env.NODE_ENV = "development";
  });

  it("is a 404 outside development", () => {
    env.NODE_ENV = "production";
    expect(() => DevPage()).toThrow(/NEXT_HTTP_ERROR_FALLBACK;404|NEXT_NOT_FOUND/);
  });

  it("shows the page while developing", () => {
    expect(DevPage()).toBeTruthy();
  });
});
