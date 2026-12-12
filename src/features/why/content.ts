import {
  Ban,
  BookCopy,
  Download,
  ClipboardCheck,
  Clock,
  Combine,
  Database,
  FileQuestion,
  FileStack,
  Filter,
  FunctionSquare,
  GitCompareArrows,
  History,
  type LucideIcon,
  MessagesSquare,
  Ruler,
  Search,
  ShieldCheck,
  Table2,
  Users,
  Workflow,
} from "lucide-react";

import type { IconCardItem } from "@/components/shared/IconCard";

/** The page's sections, in order (ids are the anchors in the URL and the list beside the page). */
export const WHY_SECTIONS = [
  { id: "source-of-truth", title: "One agreed source of truth" },
  { id: "what-goes-wrong", title: "What goes wrong without it" },
  { id: "word-and-excel", title: "Word and Excel alone" },
  { id: "how-it-helps", title: "How SpecSentinel helps" },
  { id: "research", title: "What the research says" },
] as const;

export type WhySectionId = (typeof WHY_SECTIONS)[number]["id"];

/** The TIME example: the same records, as the two programmers derived them (hours). */
export const TIME_EXAMPLE = {
  rule: "TIME is the elapsed time in hours from the first dose.",
  rows: [
    { record: "Dose", clock: "08:00", fromDose: "0", fromObservation: "−1" },
    { record: "Sample 1", clock: "09:00", fromDose: "1", fromObservation: "0" },
    { record: "Sample 2", clock: "12:00", fromDose: "4", fromObservation: "3" },
    { record: "Sample 3", clock: "20:00", fromDose: "12", fromObservation: "11" },
  ],
};

/** What a specification has to pin down for each variable, beyond its name. */
export const SPEC_DEFINES: IconCardItem[] = [
  { icon: FileQuestion, title: "Meaning", text: "What the variable represents." },
  { icon: FunctionSquare, title: "Derivation", text: "How it is calculated, step by step." },
  { icon: Database, title: "Sources", text: "Which source datasets and records it comes from." },
  { icon: Ruler, title: "Units and time reference", text: "Its units, and what time zero is." },
  { icon: Ban, title: "Missing and unusual values", text: "How missing, below-limit or exceptional values are handled." },
  { icon: Filter, title: "Records kept", text: "Which records are included or excluded, and why." },
  { icon: ClipboardCheck, title: "Checks", text: "How the result will be checked." },
];

/** What happens when people implement a specification differently. */
export const CONSEQUENCES: IconCardItem[] = [
  {
    icon: Users,
    title: "Different programmers, different datasets",
    text: "Two programmers who read a requirement differently produce different names, formats, derivations or missing-value rules. The datasets look alike but mean different things.",
  },
  {
    icon: Clock,
    title: "Doses and samples out of line",
    text: "A pharmacometric dataset depends on dosing, sampling and observation times lining up. A different time origin or dose time gives the model the wrong inputs.",
  },
  {
    icon: Combine,
    title: "Wrong merges and record selection",
    text: "Without clear join keys, inclusion rules and cohort rules, programmers keep or drop different records, or duplicate observations.",
  },
  {
    icon: ClipboardCheck,
    title: "QC that can't be completed",
    text: "A reviewer can't tell whether a dataset is right when the expected derivations are unclear, or when they read them differently from the programmer.",
  },
  {
    icon: BookCopy,
    title: "Studies that don't pool",
    text: "The same name can hide different definitions, units or derivations, and the same variable can carry different names. Pooling studies turns into harmonisation work.",
  },
  {
    icon: ShieldCheck,
    title: "A model that runs on wrong inputs",
    text: "A dataset can be perfectly valid and run in NONMEM while its derivations, timing, units or record selection are wrong, and that changes the results.",
  },
  {
    icon: History,
    title: "Changes nobody can follow",
    text: "When the specification changes and people work from different versions, nobody knows which dataset follows the approved rules, and repeating an earlier analysis gets hard.",
  },
];

/** File names as they pile up when a specification is shared as a file. */
export const FILE_COPIES = [
  "PK_Spec_v1.xlsx",
  "PK_Spec_v2.xlsx",
  "PK_Spec_v2_final.xlsx",
  "PK_Spec_v2_final_updated.xlsx",
];

/** The same content laid out two ways, in two studies' spreadsheets. */
export const TWO_LAYOUTS = [
  {
    study: "Study A",
    headers: ["Variable", "Derivation", "Source"],
    row: ["TIME", "Time from first dose", "EX"],
  },
  {
    study: "Study B",
    headers: ["Parameter", "Algorithm", "Source domain"],
    row: ["TIME", "Calculate elapsed time from dosing", "EX"],
  },
];

/** What a general-purpose document doesn't stop on its own. */
export const UNCHECKED = [
  "Duplicate or invalid variable names",
  "Missing required attributes",
  "Inconsistent data types",
  "Missing derivations",
  "Invalid or inconsistent units",
  "Missing source mappings",
  "Incomplete inclusion rules",
];

/** Reusing a previous study's specification, file by file. */
export const REUSE_STEPS = [
  "Find the most relevant previous specification.",
  "Work out which of its versions is the right one.",
  "Compare its variables and derivations with the new study.",
  "Copy what applies.",
  "Remove what was specific to the old study.",
  "Check that every copied derivation still holds.",
];

/** Questions a change raises (the definition of TAD changes after review). */
export const CHANGE_QUESTIONS = [
  "Which specification changed, and which variables?",
  "Who asked for the change, and who approved it?",
  "Which programmers need to update their code?",
  "Was a dataset already built from the old definition?",
];

/** Questions that are hard to answer when decisions live in files and emails. */
export const TEAM_QUESTIONS = [
  "Is this the approved specification?",
  "Has the programmer implemented the latest change?",
  "Did the pharmacometrician confirm this derivation?",
  "Which version produced the final dataset?",
];

export type Help = { icon: LucideIcon; problem: string; answer: string; soon?: boolean };

/** Each problem, and what SpecSentinel does about it (`soon`: planned, not there yet). */
export const HELPS: Help[] = [
  {
    icon: FileStack,
    problem: "Which file is current?",
    answer:
      "One specification, one place. Its versions are numbered (spec-1001-v1, v2…), and everyone with access sees the same one.",
  },
  {
    icon: ShieldCheck,
    problem: "Is this the approved one?",
    answer:
      "Every version shows its status: draft, in review, changes requested or approved. An approved version can't be edited; changes go into a new version.",
  },
  {
    icon: Table2,
    problem: "Every study lays it out differently",
    answer:
      "Specifications are built as structured tables, with typed columns and lists linked to the source datasets, the same way in every study.",
  },
  {
    icon: MessagesSquare,
    problem: "Decisions lost in emails",
    answer:
      "Comments sit on the cell or row they're about, with @mentions. Reviewers approve or request changes, and the review history records who decided what, and when.",
  },
  {
    icon: GitCompareArrows,
    problem: "What changed since the last version?",
    answer: "Compare any two versions: added, removed, changed and moved rows, renamed columns and edited texts.",
  },
  {
    icon: Workflow,
    problem: "Programmers on different versions",
    answer:
      "Programming starts from an approved version. The owner assigns main and QC programmers, who each track their rows in a private workspace.",
  },
  {
    icon: Download,
    problem: "Still need Word and Excel?",
    answer:
      "Export any version as Excel, Word or PDF for reports and archives. Drafts are marked as not approved, and every export is recorded.",
  },
  {
    icon: Search,
    problem: "Starting each study from scratch",
    answer: "A library of templates and earlier specifications to search and reuse across studies.",
    soon: true,
  },
  {
    icon: ClipboardCheck,
    problem: "Nothing checks the content",
    answer:
      "Built-in checks for NONMEM specifications: variable names, required attributes, units and derivations.",
    soon: true,
  },
];
