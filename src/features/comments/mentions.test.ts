import { describe, expect, it } from "vitest";

import { matchPeople, mentionedIn, mentionQuery, splitMentions } from "./mentions";

const ann = { userId: "a", name: "Ann", email: "ann@example.com" };
const annLee = { userId: "al", name: "Ann Lee", email: "lee@example.com" };
const ben = { userId: "b", name: "Ben", email: "ben@example.com" };

describe("mentions", () => {
  it("finds what's typed after an @ at the caret", () => {
    expect(mentionQuery("Hi @An", 6)).toEqual({ start: 3, query: "An" });
    expect(mentionQuery("@", 1)).toEqual({ start: 0, query: "" });
    expect(mentionQuery("mail me@x", 9)).toBeNull(); // not after a space
    expect(mentionQuery("Hi @Ann L", 9)).toEqual({ start: 3, query: "Ann L" }); // a full name
    expect(mentionQuery("Hi @Ann\nand", 11)).toBeNull();
  });

  it("matches the start of any word of a name or email", () => {
    expect(matchPeople([ann, annLee, ben], "le").map((p) => p.userId)).toEqual(["al"]);
    expect(matchPeople([ann, annLee, ben], "ann l").map((p) => p.userId)).toEqual(["al"]);
    expect(matchPeople([ann, annLee, ben], "ann lee and more")).toEqual([]); // typed past it: closes
    expect(matchPeople([ann, annLee, ben], "ben@").map((p) => p.userId)).toEqual(["b"]);
    expect(matchPeople([ann, annLee, ben], "").map((p) => p.userId)).toEqual(["a", "al", "b"]);
  });

  it("keeps only the people still named in the text", () => {
    expect(mentionedIn("@Ann Lee see this", [annLee, ben])).toEqual(["al"]);
  });

  it("splits out each mention, longest name first", () => {
    expect(splitMentions("@Ann Lee and @Ann", [ann, annLee])).toEqual([
      { text: "@Ann Lee", mention: annLee },
      { text: " and " },
      { text: "@Ann", mention: ann },
    ]);
  });
});
