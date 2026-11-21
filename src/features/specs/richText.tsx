import type { JSONContent } from "@tiptap/react";
import { Fragment } from "react";

import { cn } from "@/lib/utils";

/**
 * Rich-text cell values are Tiptap documents stored as JSON strings. The server allows only
 * paragraphs, line breaks, bullet and numbered lists, and bold / italic / underline / code /
 * subscript / superscript (app/modules/specs/rich_text.py); the editor offers the same.
 */

/** Typography for rich text, in the editor and when shown (Tailwind resets lists and code). */
export const RICH_TEXT_CLASS = cn(
  "text-sm [&_p]:min-h-[1lh]",
  "[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li>p]:my-0",
  "[&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em]",
);

/** The stored value as a document; plain text (e.g. from before) becomes paragraphs. */
export function parseRichText(value: string): JSONContent {
  if (value) {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === "object" && (parsed as JSONContent).type === "doc") return parsed as JSONContent;
    } catch {
      // not JSON: treat it as plain text below
    }
  }
  return {
    type: "doc",
    content: value
      .split("\n")
      .map((line) => (line ? { type: "paragraph", content: [{ type: "text", text: line }] } : { type: "paragraph" })),
  };
}

const MARK_TAGS: Record<string, keyof React.JSX.IntrinsicElements> = {
  bold: "strong",
  italic: "em",
  underline: "u",
  code: "code",
  subscript: "sub",
  superscript: "sup",
};

function renderNode(node: JSONContent, key: number): React.ReactNode {
  const children = node.content?.map(renderNode);
  switch (node.type) {
    case "paragraph":
      return <p key={key}>{children}</p>;
    case "bulletList":
      return <ul key={key}>{children}</ul>;
    case "orderedList":
      return (
        <ol key={key} start={typeof node.attrs?.start === "number" ? node.attrs.start : undefined}>
          {children}
        </ol>
      );
    case "listItem":
      return <li key={key}>{children}</li>;
    case "hardBreak":
      return <br key={key} />;
    case "text":
      // Wrap the text in its marks, innermost first; unknown marks are ignored
      return (
        <Fragment key={key}>
          {(node.marks ?? []).reduceRight<React.ReactNode>((inner, mark) => {
            const Tag = MARK_TAGS[mark.type ?? ""];
            return Tag ? <Tag>{inner}</Tag> : inner;
          }, node.text)}
        </Fragment>
      );
    default:
      return null; // the server refuses anything else
  }
}

/** A rich-text value, shown formatted (rendered as React elements, never as raw HTML). */
export function RichTextView({ value, className }: { value: string; className?: string }) {
  const doc = parseRichText(value);
  return <div className={cn(RICH_TEXT_CLASS, className)}>{doc.content?.map(renderNode)}</div>;
}
