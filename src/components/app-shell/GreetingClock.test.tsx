import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { firstNameOf } from "@/lib/format";
import { GreetingClock, greetingFor } from "./GreetingClock";

vi.mock("@/features/auth/hooks/useMe", () => ({ useMe: () => ({ data: { name: "Ann Lee" } }) }));

describe("GreetingClock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 26, 9, 30, 5)); // 09:30:05 local time
  });
  afterEach(() => vi.useRealTimers());

  it("greets by the time of day", () => {
    expect([9, 12, 16, 17, 23].map((hour) => greetingFor(hour).text)).toEqual([
      "Good morning",
      "Good afternoon",
      "Good afternoon",
      "Good evening",
      "Good evening",
    ]);
    expect(firstNameOf("  Md. Aminul Islam ")).toBe("Aminul");
    expect(firstNameOf("Ann Lee")).toBe("Ann");
    expect(firstNameOf("J.")).toBe("J.");
  });

  it("shows the first name and a clock that ticks every second", () => {
    render(<GreetingClock />);
    const greeting = screen.getByText("Good morning");
    // Each part of the day in its own colour
    expect(greeting).toHaveClass("text-greeting-morning");
    expect([greetingFor(14).className, greetingFor(20).className]).toEqual([
      "text-greeting-afternoon",
      "text-greeting-evening",
    ]);
    expect(greeting.parentElement).toHaveTextContent("Good morning, Ann");
    const clock = screen.getByRole("time");
    expect(clock).toHaveTextContent(/09:30:05/);
    act(() => vi.advanceTimersByTime(2000));
    expect(clock).toHaveTextContent(/09:30:07/);
  });
});
