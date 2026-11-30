import { describe, expect, it } from "vitest";

import { profileFormSchema } from "./schema";

const check = (phone: string) => profileFormSchema.safeParse({ name: "Ann", phone });

describe("profile form", () => {
  it("takes no phone number, or one with its country code", () => {
    expect(check("").success).toBe(true);
    expect(check("+880 1712 345678").success).toBe(true);
    expect(check("+1 (415) 555-0132").success).toBe(true);
  });

  it("asks for the country code", () => {
    const result = check("01712 345678");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Start with + and your country code, e.g. +880 1712 345678");
  });

  it("still needs the name", () => {
    expect(profileFormSchema.safeParse({ name: " ", phone: "" }).success).toBe(false);
  });
});
