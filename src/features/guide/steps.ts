/**
 * The user guide (/guide): each step of using SpecSentinel, with its screenshots. The images are
 * made by `pnpm guide:screenshots` (scripts/guide/screenshots.spec.ts), which saves each one
 * as `public/images/guide/<shot>.jpg`: the same names as here. Text may use **bold**.
 */

export type GuideShot = {
  /** The image's name in public/images/guide (without .jpg); the screenshot script uses it too. */
  shot: string;
  alt: string;
  caption: string;
  /** What to do, in order. */
  actions?: string[];
};

export type GuideStep = {
  id: string;
  title: string;
  intro: string;
  shots: GuideShot[];
  tips?: string[];
};

/** Every screenshot's size (the script's browser window), so the page reserves the space. */
export const SHOT_SIZE = { width: 1440, height: 900 };

export const GUIDE_STEPS: GuideStep[] = [
  {
    id: "getting-started",
    title: "Getting started",
    intro: "Create your account, confirm your email and fill in your profile.",
    shots: [
      {
        shot: "sign-up",
        alt: "The sign-up form with name, work email and password",
        caption: "Sign up with your work email, or with Google.",
        actions: [
          "Click **Sign up** at the top of the page.",
          "Enter your **full name**, **work email** and a **password**.",
          "Open the link in the email we send you to verify your address.",
        ],
      },
      {
        shot: "profile",
        alt: "The profile settings page with a photo, name and phone number",
        caption: "Your profile: a photo, your name and an optional phone number.",
        actions: ["Open **Settings → Profile** in the sidebar.", "Add a photo and position it in the circle."],
      },
    ],
  },
  {
    id: "create-project",
    title: "Create a project",
    intro: "A project holds the studies of one compound or program, and their specifications.",
    shots: [
      {
        shot: "new-project",
        alt: "The New project dialog with the project code, title and compound filled in",
        caption: "A project needs only its code; the rest is optional.",
        actions: [
          "Open **Projects** and click **New project**.",
          "Enter the **project code** (e.g. BX-100), and if you like a title, the compound and the indication.",
          "Click **Create project**.",
        ],
      },
      {
        shot: "project",
        alt: "A project's page with its details and an empty list of studies",
        caption: "The project's page lists its studies.",
      },
    ],
    tips: ["A project's owner can mark it **completed**: everything in it becomes read-only until it's re-opened."],
  },
  {
    id: "add-study",
    title: "Add a study",
    intro: "Each study in the project gets its own specifications.",
    shots: [
      {
        shot: "new-study",
        alt: "The Add study dialog with the study number and title",
        caption: "A study is identified by its number.",
        actions: [
          "On the project's page, click **Add study**.",
          "Enter the **study number** (e.g. 1001) and click **Add study**.",
        ],
      },
      {
        shot: "study",
        alt: "A study's page with no specifications yet",
        caption: "The study's page will list every version of its specifications.",
      },
    ],
  },
  {
    id: "create-specification",
    title: "Create a specification",
    intro:
      "A specification describes one NONMEM dataset. You set up its first version in three steps, each saved as you go.",
    shots: [
      {
        shot: "new-specification",
        alt: "The New specification dialog with a name and a version number",
        caption: "Give it a name and the first version's number; it's named spec-1001-v1.",
        actions: [
          "On the study's page, click **New specification**.",
          "Keep or change the **name** and **version**, then click **Create specification**.",
        ],
      },
      {
        shot: "setup-output",
        alt: "Step 1 of the setup: the output dataset's name, label and format",
        caption: "Step 1: the dataset the specification produces.",
        actions: [
          "Enter the **dataset name**, a label and the **format** (e.g. CSV), and its sort keys.",
          "Click **Save and continue**.",
        ],
      },
      {
        shot: "setup-sources",
        alt: "Step 2 of the setup: the source datasets, each with a name and model",
        caption: "Step 2: the datasets it's built from (SDTM, ADaM or others).",
        actions: [
          "Add each **source dataset**: pick one of the suggestions or type a name.",
          "Click **Save and continue**.",
        ],
      },
      {
        shot: "setup-table",
        alt: "Step 3: the specification table with variables, labels, units, sources and derivations",
        caption: "Step 3: the specification table. Each row is a variable.",
        actions: [
          "Add the **columns** you need (Variable, Label, Unit, Source, Derivation…).",
          "Add **rows**, or paste a block copied from Excel.",
          "Click a cell to type; **Enter** saves and moves down, **Tab** moves right.",
        ],
      },
      {
        shot: "list-column",
        alt: "Making the Source column a list column whose values are the source datasets",
        caption: "A column can be a list: its own values, the source datasets or another column's values.",
        actions: [
          "Open a column's **⋯** menu and choose **List**.",
          "Pick where its values come from, then click **Make it a list column**.",
        ],
      },
    ],
    tips: [
      "Columns can be **text**, **rich text** (bold, lists, code…) or **lists**. Lock columns to keep them in view.",
    ],
  },
  {
    id: "share",
    title: "Share and roles",
    intro: "Invite people to a project, a study or one specification, each with a role.",
    shots: [
      {
        shot: "share",
        alt: "The Share dialog with an email to invite and the role to give",
        caption: "Owners invite people by email with a role.",
        actions: [
          "Open **Share** (on a specification: **Actions → Share specification**).",
          "Enter an email, pick the **role** and click **Invite**.",
        ],
      },
    ],
    tips: [
      "**Viewer**: reads and exports. **Reviewer**: also comments and reviews. **Editor**: also writes and changes. **Owner**: everything, including sharing and deleting.",
      "A role on a project applies to all its studies and specifications.",
    ],
  },
  {
    id: "comments",
    title: "Comments and mentions",
    intro: "Discuss a cell or a row right where it is.",
    shots: [
      {
        shot: "comments",
        alt: "The comments panel open beside the specification, with a thread on a cell",
        caption: "Threads sit on a cell or a row; type @ to mention someone.",
        actions: [
          "Hover a cell and click its **comment** marker.",
          "Write your comment; type **@** to mention someone, who gets notified.",
          "**Reply**, or **Resolve** the thread once it's settled.",
        ],
      },
    ],
  },
  {
    id: "review",
    title: "Review and approve",
    intro: "Send a version for review; a reviewer approves it or asks for changes.",
    shots: [
      {
        shot: "submit-review",
        alt: "The Submit for review dialog with a reviewer picked and a change note",
        caption: "Pick reviewers (or invite them by email) and add a note.",
        actions: [
          "On the version's page, click **Submit for review**.",
          "Pick the **reviewers**, add a note and submit.",
        ],
      },
      {
        shot: "review-history",
        alt: "The Review history tab showing the submission and its approval",
        caption: "The Review history tab keeps every submission and decision.",
      },
    ],
    tips: ["While a version is in review it can't change. If changes are requested, edit it and **Submit again**."],
  },
  {
    id: "versions",
    title: "Versions and comparing",
    intro: "Once a version is approved, the next one starts as a copy of it.",
    shots: [
      {
        shot: "versions",
        alt: "The study's specifications table listing v1 approved and v2 as a draft",
        caption: "Every version has its own row in the study's table.",
        actions: ["On the study's page, click **New version** and pick the specification."],
      },
      {
        shot: "compare",
        alt: "Comparing v2 with v1: the changed cells highlighted",
        caption: "Compare shows what changed since the previous version.",
        actions: ["On a version's page, click **Compare with v1**."],
      },
    ],
  },
  {
    id: "export",
    title: "Export",
    intro: "Hand the specification over as a file.",
    shots: [
      {
        shot: "export",
        alt: "The Export menu offering Excel, Word and PDF",
        caption: "Excel to work from, Word to read and edit, PDF to file.",
        actions: ["On a version's page, click **Export** and pick the format."],
      },
    ],
    tips: ["Drafts are marked as not approved in the file."],
  },
  {
    id: "programming",
    title: "Programming the dataset",
    intro: "On an approved version, programmers track their work row by row.",
    shots: [
      {
        shot: "assign-programmers",
        alt: "The Assign programmers dialog with a main and a QC programmer picked",
        caption: "The owner assigns main and QC programmers.",
        actions: [
          "Open the **Programmers** tab and click **Assign programmers**.",
          "Pick the **main** and **QC** programmers and save.",
        ],
      },
      {
        shot: "workspace",
        alt: "A programmer's workspace with row statuses, colours, a note and a group",
        caption: "Your workspace is private: status, colour, notes and groups per row.",
        actions: [
          "Click **My workspace**.",
          "Select rows (Shift-click for a range) and right-click to set the **status**, a **colour**, a **note** or a **group**.",
        ],
      },
    ],
  },
  {
    id: "notifications",
    title: "Notifications",
    intro: "Stay on top of mentions, review requests, decisions and invitations.",
    shots: [
      {
        shot: "notifications",
        alt: "The notifications list open from the bell",
        caption: "The bell lists everything that needs you; click one to go there.",
      },
      {
        shot: "mention-emails",
        alt: "The mention email settings: immediately, in a digest or never",
        caption: "Choose how mention emails reach you.",
        actions: ["Open **Settings → Mention emails**."],
      },
    ],
  },
];
