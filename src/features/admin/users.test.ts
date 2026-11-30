import { describe, expect, it } from "vitest";

import type { UserRead } from "@/api/generated/models";
import { userActions } from "./users";

const ADMIN = { id: "me", permissions: ["admin:view", "users:manage"] };
const SUPER_ADMIN = { id: "me", permissions: ["admin:view", "roles:manage", "users:manage"] };

const user = (extra: Partial<UserRead> = {}): UserRead => ({
  id: "ann",
  email: "ann@example.com",
  name: "Ann",
  imageUrl: null,
  emailVerified: true,
  hasPassword: true,
  platformRole: "user",
  status: "active",
  lastLoginAt: null,
  createdAt: "2026-11-30T10:00:00Z",
  ...extra,
});

describe("userActions", () => {
  it("lets admins block or unblock users and resend verification, but not change roles", () => {
    expect(userActions(ADMIN, user({ emailVerified: false }))).toEqual({
      block: true,
      unblock: false,
      resendVerification: true,
      changeRole: false,
    });
    expect(userActions(ADMIN, user({ status: "blocked" }))).toMatchObject({ block: false, unblock: true });
  });

  it("keeps admins away from other admins; super admins manage them and roles", () => {
    expect(userActions(ADMIN, user({ platformRole: "admin" }))).toMatchObject({ block: false, changeRole: false });
    expect(userActions(SUPER_ADMIN, user({ platformRole: "super_admin" }))).toMatchObject({
      block: true,
      changeRole: true,
    });
  });

  it("offers nothing on your own account, or without users:manage", () => {
    const none = { block: false, unblock: false, resendVerification: false, changeRole: false };
    expect(userActions(SUPER_ADMIN, user({ id: "me" }))).toEqual(none);
    expect(userActions({ id: "me", permissions: [] }, user())).toEqual(none);
  });

  it("only resends verification to someone active and unverified", () => {
    expect(userActions(ADMIN, user({ emailVerified: false, status: "blocked" })).resendVerification).toBe(false);
    expect(userActions(ADMIN, user()).resendVerification).toBe(false);
  });
});
