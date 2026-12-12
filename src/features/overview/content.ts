import {
  AtSign,
  Bell,
  Building2,
  CalendarRange,
  CheckCheck,
  ClipboardCheck,
  Columns3,
  Copy,
  FileCheck2,
  FileCode2,
  FileDown,
  FileSpreadsheet,
  FolderTree,
  Gauge,
  GitCompareArrows,
  History,
  Layers,
  LayoutDashboard,
  Library,
  ListChecks,
  ListTree,
  Lock,
  Mail,
  MessageSquare,
  MessageSquareWarning,
  MessagesSquare,
  Palette,
  Send,
  ShieldCheck,
  Sparkles,
  SquareTerminal,
  StickyNote,
  Tags,
  UserCog,
  UserPlus,
  ScanSearch,
  Wand2,
} from "lucide-react";

import type { IconCardItem } from "@/components/shared/IconCard";

export type FeatureGroup = {
  /** The section's anchor (and its place in the list beside the page). */
  id: string;
  title: string;
  /** The step of the workflow it is, in the strip at the top. */
  step: string;
  intro: string;
  /** A guide screenshot (public/images/guide/<shot>.jpg) and the guide step that explains it. */
  shot: { name: string; alt: string; caption: string };
  guide: string;
  items: IconCardItem[];
};

/** What SpecSentinel does today, in the order of the work. Keep it true to what's built. */
export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: "organise",
    title: "Organise projects, studies and specifications",
    step: "Organise",
    intro: "Everything has its place: a project holds its studies, and a study holds its dataset specifications.",
    shot: {
      name: "versions",
      alt: "A study page listing its specifications, one row per version with its status",
      caption: "A study lists every version of every specification, with its status.",
    },
    guide: "create-project",
    items: [
      {
        icon: FolderTree,
        title: "Projects, studies, specifications",
        text: "A clear hierarchy, so a specification is always found in the study it belongs to.",
      },
      {
        icon: Tags,
        title: "Named versions",
        text: "Each specification has a name and numbered versions (spec-1001-v1, v2…), unique within the study.",
      },
      {
        icon: Lock,
        title: "Completed means read-only",
        text: "The owner marks a project or study completed, and everything inside it is locked until it's re-opened.",
      },
      {
        icon: LayoutDashboard,
        title: "A dashboard for your work",
        text: "Your counts, versions waiting for your review, invitations, recent activity and quick links.",
      },
    ],
  },
  {
    id: "write",
    title: "Write structured specifications",
    step: "Write",
    intro:
      "A specification is built as a structured table, step by step, rather than as free text, so every study has the same shape.",
    shot: {
      name: "setup-table",
      alt: "The specification table being edited, with variables, labels, units, sources and derivations",
      caption: "The table step: one row per variable, typed columns, saved as you go.",
    },
    guide: "create-specification",
    items: [
      {
        icon: Wand2,
        title: "A guided setup",
        text: "Three steps: the output dataset, its source datasets, then the table. Each is saved as you go.",
      },
      {
        icon: Columns3,
        title: "Typed columns",
        text: "Text, rich text (formatting for derivations) and list columns, added and arranged as the study needs.",
      },
      {
        icon: ListTree,
        title: "Linked lists",
        text: "A list column can take its values from its own options, the source datasets or another column, one or several per cell.",
      },
      {
        icon: ListChecks,
        title: "Values outside the list stand out",
        text: "A value that isn't in its column's list is marked, so typos and stale sources are seen at once.",
      },
    ],
  },
  {
    id: "collaborate",
    title: "Share and discuss in place",
    step: "Discuss",
    intro: "The people who define, build and check the dataset work in the same specification, with the right access.",
    shot: {
      name: "comments",
      alt: "A comment thread open beside the specification table, on one of its cells",
      caption: "Comments sit on the cell or row they're about.",
    },
    guide: "share",
    items: [
      {
        icon: UserPlus,
        title: "Share with roles",
        text: "Invite people by email to a project, study or specification as owner, editor, reviewer or viewer.",
      },
      {
        icon: MessageSquare,
        title: "Comments on cells and rows",
        text: "Threads with replies, resolved and re-opened as the discussion goes; open ones are counted on the page.",
      },
      {
        icon: AtSign,
        title: "@mentions",
        text: "Mention anyone with access: they get a link straight to the thread, and the cell it's about is highlighted.",
      },
      {
        icon: Bell,
        title: "Notifications",
        text: "An in-app bell and emails, with mention emails sent at once, in a digest or never, as each person prefers.",
      },
    ],
  },
  {
    id: "review",
    title: "Review, approve and control change",
    step: "Approve",
    intro:
      "A version is reviewed and approved before anyone programs from it, and every change after that is a new, comparable version.",
    shot: {
      name: "compare",
      alt: "Two versions compared, showing added, removed and changed rows",
      caption: "Compare any two versions: what was added, removed, changed or moved.",
    },
    guide: "review",
    items: [
      {
        icon: Send,
        title: "Send for review",
        text: "Pick reviewers among the people with access, or invite new ones by email as you submit.",
      },
      {
        icon: CheckCheck,
        title: "Approve or request changes",
        text: "Reviewers decide in the app; a request for changes comes with the comments that explain it.",
      },
      {
        icon: ShieldCheck,
        title: "Approved versions are locked",
        text: "An approved version can't be edited. Changes start a new draft version from it.",
      },
      {
        icon: History,
        title: "Review history",
        text: "Who submitted each version, who was asked, who decided what, and when.",
      },
      {
        icon: GitCompareArrows,
        title: "Compare versions",
        text: "Rows added, removed, changed and moved, renamed columns, and changes to the output and sources.",
      },
    ],
  },
  {
    id: "program",
    title: "Program from the approved version",
    step: "Program",
    intro:
      "Programming starts only once a version is approved, so programmers and QC programmers all work from the same agreed rules.",
    shot: {
      name: "workspace",
      alt: "A programmer's workspace: specification rows with statuses, colours, notes and groups",
      caption: "Each programmer's private workspace: status, colour, notes and groups per row.",
    },
    guide: "programming",
    items: [
      {
        icon: UserCog,
        title: "Assign programmers",
        text: "The owner assigns main and QC programmers among the people who have access.",
      },
      {
        icon: StickyNote,
        title: "A private workspace",
        text: "Each programmer marks rows with a status and a note, and sees what's left to do.",
      },
      {
        icon: Palette,
        title: "Colours and groups",
        text: "Colour rows and gather them into named groups, each with its own table and menu.",
      },
      {
        icon: Gauge,
        title: "Progress for owners",
        text: "Owners see how far each programmer is, never their private marks.",
      },
      {
        icon: Layers,
        title: "Carried to the next version",
        text: "When the next version is approved, the workspace comes along, and changed rows go back to To do.",
      },
    ],
  },
  {
    id: "export",
    title: "Export for reports and archives",
    step: "Export",
    intro: "Word and Excel stay useful formats: any version can leave SpecSentinel as a document.",
    shot: {
      name: "export",
      alt: "The export menu on a version, offering Excel, Word and PDF",
      caption: "Export any version as Excel, Word or PDF.",
    },
    guide: "export",
    items: [
      {
        icon: FileSpreadsheet,
        title: "Excel, Word and PDF",
        text: "The whole specification, laid out for reading, printing or attaching to a report.",
      },
      {
        icon: FileCheck2,
        title: "Drafts are marked",
        text: "A version that isn't approved says so on every export, so it can't pass for the final one.",
      },
      {
        icon: FileDown,
        title: "Every export recorded",
        text: "Who exported which version, in which format, and when.",
      },
    ],
  },
];

export type UpcomingTier = { id: string; title: string; text: string; badge: string; items: IconCardItem[] };

/** What's coming, the AI dataset builder first. Keep it true to the plans (server TODO.md, design doc part B). */
export const UPCOMING: UpcomingTier[] = [
  {
    id: "ai",
    title: "Coming soon: datasets built by AI",
    text: "Write the derivation rules in the specification; AI turns them into the dataset.",
    badge: "Coming soon",
    items: [
      {
        icon: Sparkles,
        title: "From derivation rules to a dataset",
        text: "AI reads each variable's derivation, writes the program that builds the dataset from your source data, and runs it.",
      },
      {
        icon: FileCode2,
        title: "A program you can review",
        text: "The code comes with the dataset, so programmers and QC can read it, rerun it and check every step.",
      },
      {
        icon: MessageSquareWarning,
        title: "Unclear rules flagged first",
        text: "Before building, AI points out derivations that could be read more than one way, so they're settled in the specification.",
      },
    ],
  },
  {
    id: "next",
    title: "Next: NONMEM-aware specifications",
    text: "Being designed now. They teach SpecSentinel what a variable means to NONMEM.",
    badge: "Next",
    items: [
      {
        icon: SquareTerminal,
        title: "The $INPUT line",
        text: "Export the NONMEM $INPUT record straight from the approved specification, with dropped items marked.",
      },
      {
        icon: ClipboardCheck,
        title: "Built-in checks",
        text: "Consistency checks on variable names, required items such as ID, TIME and DV, attributes, units and derivations.",
      },
      {
        icon: Copy,
        title: "A PopPK starter template",
        text: "Start a population PK specification from standard variables, then add what your study needs.",
      },
    ],
  },
  {
    id: "planned",
    title: "Planned",
    text: "On the list, after the NONMEM work.",
    badge: "Planned",
    items: [
      {
        icon: Library,
        title: "A library to reuse",
        text: "Variables, derivations and codelists to search and reuse across studies, for your workspace or for everyone.",
      },
      {
        icon: ListTree,
        title: "Codelists and people in lists",
        text: "List columns whose values come from a codelist, or from the people working on the study.",
      },
      {
        icon: Columns3,
        title: "Standard column sets",
        text: "Pick a column layout once and use it in every new specification.",
      },
      {
        icon: Copy,
        title: "Copy a specification",
        text: "Start a new specification from one in any study you can see, as a fresh draft.",
      },
      {
        icon: Building2,
        title: "Team workspaces",
        text: "Organisations with shared projects and members, alongside each person's own workspace.",
      },
    ],
  },
  {
    id: "exploring",
    title: "Ideas we're exploring",
    text: "Not yet planned in detail. Tell us if you'd use them.",
    badge: "Exploring",
    items: [
      {
        icon: MessagesSquare,
        title: "Project communication in one place",
        text: "A project's messages and emails kept with the project, instead of in everyone's inbox.",
      },
      {
        icon: CalendarRange,
        title: "Project management",
        text: "Timelines, tasks and milestones for each study's datasets, from specification to delivery.",
      },
      {
        icon: ScanSearch,
        title: "Checking a dataset against its specification",
        text: "Compare a built dataset with the approved specification: variables, types, labels and units.",
      },
      {
        icon: Mail,
        title: "Mail from your own domain",
        text: "Emails sent from your organisation's address, so they reach your team's inbox reliably.",
      },
    ],
  },
];
