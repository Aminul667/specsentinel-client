import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { parseRichText, RichTextView } from "./richText";

const doc = (content: unknown[]) => JSON.stringify({ type: "doc", content });

describe("parseRichText", () => {
  it("reads a stored document", () => {
    const value = doc([{ type: "paragraph", content: [{ type: "text", text: "Hi" }] }]);
    expect(parseRichText(value)).toEqual(JSON.parse(value));
  });

  it("turns plain text into one paragraph per line", () => {
    expect(parseRichText("a\n\nb")).toEqual({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "a" }] },
        { type: "paragraph" },
        { type: "paragraph", content: [{ type: "text", text: "b" }] },
      ],
    });
  });
});

describe("RichTextView", () => {
  it("shows formatting and lists", () => {
    const value = doc([
      {
        type: "paragraph",
        content: [
          { type: "text", text: "DV", marks: [{ type: "code" }, { type: "bold" }] },
          { type: "text", text: " in mg/m" },
          { type: "text", text: "2", marks: [{ type: "superscript" }] },
        ],
      },
      {
        type: "bulletList",
        content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "BLQ = 0" }] }] }],
      },
    ]);
    const { container } = render(<RichTextView value={value} />);
    expect(container.querySelector("code strong")).toHaveTextContent("DV");
    expect(container.querySelector("sup")).toHaveTextContent("2");
    expect(screen.getByRole("listitem")).toHaveTextContent("BLQ = 0");
  });

  it("never renders markup from the text, and skips anything it doesn't know", () => {
    const value = doc([
      { type: "paragraph", content: [{ type: "text", text: "<img src=x onerror=alert(1)>" }] },
      { type: "image", attrs: { src: "x" } },
      { type: "paragraph", content: [{ type: "text", text: "kept", marks: [{ type: "link" }] }] },
    ]);
    const { container } = render(<RichTextView value={value} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent("<img src=x onerror=alert(1)>");
    expect(container).toHaveTextContent("kept");
    expect(container.querySelector("a")).toBeNull();
  });
});
