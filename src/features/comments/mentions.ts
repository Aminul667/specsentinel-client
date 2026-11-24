import type { PersonRead } from "@/api/generated/models";

/** What's being typed after an "@" just before the caret (null when not mentioning). */
export function mentionQuery(text: string, caret: number): { start: number; query: string } | null {
  const match = /(^|\s)@([^\s@]{0,30})$/.exec(text.slice(0, caret));
  if (!match) return null;
  return { start: caret - match[2]!.length - 1, query: match[2]! };
}

/** People whose name or email starts a word with the query, best first. */
export function matchPeople(people: PersonRead[], query: string, limit = 6): PersonRead[] {
  const q = query.toLowerCase();
  const startsWord = (value: string) =>
    value
      .toLowerCase()
      .split(/[\s.@_-]+/)
      .some((word) => word.startsWith(q));
  return people.filter((person) => !q || startsWord(person.name) || startsWord(person.email)).slice(0, limit);
}

/** The people still mentioned in the text (their "@Name" is in it). */
export function mentionedIn(text: string, people: PersonRead[]): string[] {
  return people.filter((person) => text.includes(`@${person.name}`)).map((person) => person.userId);
}

export type TextPart = { text: string; mention?: PersonRead };

/** The text split so each "@Name" of someone mentioned can be shown as a mention. */
export function splitMentions(text: string, mentions: PersonRead[]): TextPart[] {
  if (mentions.length === 0) return [{ text }];
  // Longest names first, so "@Ann Lee" wins over "@Ann"
  const names = [...mentions].sort((a, b) => b.name.length - a.name.length);
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`@(${names.map((person) => escape(person.name)).join("|")})`, "g");
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ text: match[0], mention: names.find((person) => person.name === match[1]) });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
