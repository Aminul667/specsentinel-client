---
name: frontend-design
description: Design and UI rules for SpecSentinel's frontend. Use whenever creating or changing anything visible in specsentinel-client - pages, layouts, components, forms, tables, empty/loading/error states, colours, typography, spacing, dark mode, responsiveness or accessibility.
---

# SpecSentinel frontend design

SpecSentinel is a working tool: pharmacometricians and programmers spend hours writing and reviewing NONMEM dataset specifications. Design for **clarity, calm and speed** over decoration. Every screen should make the next action obvious and keep data readable.

Before building UI, read this whole file. Before calling UI work done, go through the checklist at the end.

## 1. Principles

1. **Content first.** Data (variables, derivations, review status) is the hero. Chrome stays quiet: muted surfaces, thin borders, one accent colour for actions.
2. **One primary action per view.** One `default` (teal) button per screen or card; everything else is `outline`, `ghost` or a link.
3. **Every state is designed.** Loading, empty, error, success, disabled and "not allowed" are part of the feature, not afterthoughts (section 6).
4. **Consistency beats novelty.** Reuse the components and patterns below before inventing new ones. A new pattern needs a reason.
5. **Accessible by default.** Keyboard, screen reader, contrast and reduced motion are requirements (section 8).
6. **Fast by construction.** Prerendered shells, skeletons and no layout shift (section 9).

## 2. Colour: tokens only

All colours live in `src/app/globals.css` ("Clinical Teal", light on `:root`, dark on `.dark`). ESLint rejects hex/rgb/oklch values and Tailwind palette classes (`bg-teal-600`, `text-white`).

| Role | Classes |
| --- | --- |
| Page / surfaces | `bg-background`, `bg-card`, `bg-muted` (recessed areas, auth page backdrop) |
| Text | `text-foreground` (primary), `text-muted-foreground` (secondary, hints, captions) |
| Lines | `border` (uses `border-border`), `bg-border` for 1px rules |
| Actions / brand | `bg-primary text-primary-foreground`, links `text-primary` |
| Soft emphasis | `bg-accent text-accent-foreground` (icons in circles, hovers, info), `bg-secondary text-secondary-foreground` |
| Errors | `text-destructive`, `bg-destructive/10` + `border-destructive/30` for inline error boxes |
| Feedback | `bg-success`, `bg-warning`, `bg-info` + matching `-foreground` |
| Review status | `bg-status-{draft,review,approved,changes}` + `text-status-*-foreground` |
| Backdrops | `bg-overlay` |

Rules:
- **Meaning never relies on colour alone**: pair it with an icon or text ("Approved", a check icon).
- Teal is for actions and focus. Don't use it for large decorative areas.
- Green means approved/success, amber means in review/warning, red means changes requested/error. Never reuse these hues for anything else.
- Need a new colour? Add a token (light + dark + `@theme inline` entry), never a one-off value.

## 3. Typography

- Font: Geist (sans) for everything; Geist Mono (`font-mono`) for **code-like data**: NONMEM variable names (`DV`, `EVID`), codelist values, `$INPUT` lines, IDs.
- Scale (use these, don't invent sizes):

| Use | Classes |
| --- | --- |
| Marketing hero | `text-4xl sm:text-5xl font-semibold tracking-tight text-balance` |
| Page title (app) | `text-2xl font-semibold tracking-tight` |
| Section / card title | `text-base` or `text-lg font-semibold` (shadcn `CardTitle`) |
| Auth card title | `text-xl font-semibold` |
| Body | `text-sm` in the app, `text-base`/`text-lg` on marketing pages |
| Secondary | `text-sm text-muted-foreground` |
| Captions, badges, table meta | `text-xs` |

- Headings use `text-balance`; paragraphs `text-pretty`; keep line length under ~70 characters (`max-w-prose` / `max-w-2xl`).
- Numbers that line up (counts, versions, units) use `tabular-nums`.
- Don't uppercase sentences. Small labels may use `uppercase tracking-wide text-xs`.

## 4. Layout and spacing

- Use flex/grid with `gap-*`, not margins between siblings.
- Spacing rhythm: `gap-1`/`gap-2` inside a control group, `gap-3`/`gap-4` between fields, `gap-6` between sections/cards, `gap-8`+ between page regions.
- Content widths: app pages `mx-auto max-w-5xl` (wide data views may use `max-w-7xl` or full width); auth cards `max-w-md`; prose `max-w-prose`.
- Page padding: minimal, `p-3 md:p-4` inside the app shell (set once in `AppShell`); `px-4` gutters on public pages.
- **Mobile first.** Start with one column, add columns at `sm`/`md`/`lg`. Nothing scrolls sideways except tables/grids inside their own `overflow-x-auto` container.
- Route groups: `(public)` pages get the navbar/footer; `(public)/(auth)` pages are a centred card; `(app)` pages render inside `AppShell` (sidebar + top bar). Never re-implement those frames inside a page.

## 5. Components

Use shadcn/ui components from `src/components/ui` (our code: fix them freely; after `shadcn add`, run `pnpm lint` and replace palette colours with tokens). Prefer:

| Need | Use |
| --- | --- |
| Actions | `Button` (`default` = primary, `outline`, `ghost`, `destructive`; `size="sm"` in dense UI) |
| Forms | `AppForm` + `AppInputField` / `AppPasswordField` + `AppSubmitButton` (generated Zod schema, errors under fields) |
| Wide tables (many columns) | Give the page full width (`max-w-none`) and add `useTableZoom` + `TableZoomControls` (− % + Fit 100%, CSS `zoom` on the table, remembered per browser, never below 50%); keep the horizontal scrollbar. Frozen columns use sticky positioning with fixed widths. See `SpecTablePreview` |
| Multi-step flows | Full pages with the shared `Stepper` on top (done ✓ / current / to do / coming soon; finished steps are links), one step per page (`?step=`), each step saved on "Save and continue", "Back" on the left, the primary button on the right. See the specification setup wizard |
| Text with suggestions (free text allowed) | `AppComboboxField` (themed list, filters as you type, keyboard support). Never the native `<datalist>` or `<select>`: browsers draw those themselves, ignoring our theme |
| Grouped content | `Card` only when it separates a real unit (a spec, a workspace). Don't nest cards. |
| Status | `Badge` with status tokens |
| Create/edit forms | `FormDialog` (modal) with an `AppForm` inside: e.g. "New project", "Edit study" |
| Lists of items (projects, studies, specs, users) | A `Table` in a `DataTableFrame`, never cards or plain lists: `ClickableTableRow`s whose first cell links to the item (`ROW_LINK_CLASS`), `SortableTableHead` + `useUrlSort` (sort in the URL; `sortRows` for lists the API returns whole), a `RowActionsMenu` (⋯) per row (unavailable actions shown disabled with "Soon"; edit/delete dialogs rendered outside the table), `SkeletonRows` while loading, `TablePagination` for paged lists; all in `src/components/shared/data-table/`. Keep a `COLUMNS` map of cell classes so header, rows and skeleton hide columns together; hidden values move into a meta line under the first cell. A section's table sits under a `SectionHeader` (h2 + its primary action). See `ProjectsView`, `StudiesTable`, `SpecsTable` |
| Read-only document views | Show content as it will read when exported: one sheet in reading order, tables fitting the width with wrapping cells (`table-fixed`, `break-words`, no truncation), a "Full width" switch via `useStoredState`. See `SpecDocument` |
| Sections that can fold away | `CollapsibleCard` (title bar with a short summary; click to open; each opens on its own, not an accordion). See the version page |
| Small delete icon | `DeleteIconButton` (quiet, red on hover; size and hover-reveal via className) |
| Menus | `DropdownMenu`; mobile navigation `Sheet`; signed-in navigation `Sidebar` |
| Loading | `Skeleton` in the shape of the content |
| Confirmations | `sonner` toasts for completed actions; inline messages for errors the user must fix |

Patterns:
- **Destructive actions** (delete spec, remove member) need a confirm step that names the thing ("Delete PopPK ABC-101?") and a `destructive` button. Prefer undo (toast with "Undo") where the backend supports it.
- **Create and edit forms open in a modal** (`FormDialog`), not a side panel: the user's choice. Keep them short; long or data-heavy editing (the spec editor) happens on the page itself, inline.
- **Progressive disclosure**: show the common fields; tuck advanced options behind a "More options" toggle.
- Icons: `lucide-react`, `aria-hidden` when next to text; icon-only buttons need `aria-label` (and a `title` tooltip).

## 6. States (always design all of them)

| State | Pattern |
| --- | --- |
| Loading | Skeletons matching the final layout (no layout shift). Spinners only inside buttons or for actions under ~1s. |
| Empty | Icon in a `bg-accent` circle, a one-line title, one sentence on what goes here, and the primary action (see the dashboard's `EmptySection`). |
| Error (data) | Plain-language message from `getApiErrorMessage`, plus a retry or next step. Never a raw status code alone. |
| Error (form) | Under the field (`AppForm` does it); form-level errors at the top of the form. |
| Success | Toast for background confirmations; a full result screen only for flows that end (email verified, password reset). |
| Disabled / soon | Visually muted + a reason (`title`, "Soon" badge, helper text). Don't hide features silently. |
| No permission | Explain who can do it ("Only the spec owner can invite people"). For specs the user can't access at all, show "not found". |

## 7. Data-heavy UI (the spec editor)

- Tables: sticky header, zebra-free, `border-b` rows, `text-sm`, `font-mono` for variable names, right-align numbers, `tabular-nums`.
- Keep columns scannable: name, label, type, units, role first; long text (derivations) truncated with full text on expand/hover.
- Keyboard first: arrow keys between cells, Enter to edit, Esc to cancel, Tab to move on. Show focus clearly.
- Autosave with a visible state ("Saving…", "Saved 2 min ago", "Couldn't save, Retry"); never lose edits silently.
- Large lists: paginate or virtualise; filters and search live in the URL (`?q=`, `?page=`) so views can be shared.
- Show review status and version prominently in the spec header.

## 8. Accessibility

- Semantic HTML first (`button`, `a`, `nav`, `main`, `h1`-`h3` in order, `table`). One `h1` per page.
- Every input has a visible label (`AppInputField` handles `htmlFor`, `aria-invalid`, `aria-describedby`).
- Visible focus on everything interactive (shadcn's `focus-visible:ring` styles; don't remove outlines).
- Contrast at least WCAG AA in **both** themes. Muted text on muted backgrounds is the usual failure: check it.
- Status messages: `role="status"`/`aria-live="polite"`; errors `role="alert"`.
- Respect `prefers-reduced-motion`: animations are short (150-250ms), subtle and optional.
- Touch targets at least 32px (`size-8`) in the app, 40px+ on marketing/mobile.
- Buttons get the pointer cursor globally (`globals.css`); don't add `cursor-pointer` per component.

## 9. Next.js and performance rules

- **Never hold back `{children}`** in a layout behind loading state. Next prerenders the shell; pages show their own skeletons.
- **No `Math.random()`, `Date.now()` or `new Date()` while rendering**; do it in effects or event handlers.
- Components reading `useSearchParams` sit inside `<Suspense>` with a skeleton fallback.
- Server Components by default; `"use client"` only where there's state, effects or browser APIs, as low in the tree as possible.
- Images through `next/image` with explicit sizes; logo via the `Logo` component.
- Data comes from generated hooks (`@/api/generated`); no fetching in `useEffect`.

## 10. Writing (UI copy)

- Write from the user's side: "Send for review", not "Submit workflow transition".
- Buttons say exactly what happens ("Create account", "Send reset link"), then the toast confirms in the past tense ("Reset link sent").
- Errors say what went wrong and how to fix it, without blame or jargon.
- Sentence case everywhere ("Shared with me", not "Shared With Me"). No exclamation marks except in a welcome.
- Use the domain's real terms correctly: specification, dataset, variable, derivation, NONMEM role, codelist, reviewer, approver.

## 11. Dark mode

Every screen must work in both themes (toggle in the navbar/top bar). Because everything uses tokens, it usually does; check shadows (keep them subtle), images/logos on dark surfaces, and status badges for contrast.

## Checklist before calling UI work done

- [ ] Only token colours; `pnpm lint` passes (the colour rule included)
- [ ] One primary action per view; destructive actions confirm
- [ ] Loading, empty, error, success, disabled states all designed
- [ ] Works at 360px wide and on desktop; nothing scrolls sideways except tables
- [ ] Light and dark mode both checked
- [ ] Keyboard: everything reachable, focus visible, Esc closes overlays
- [ ] Labels, `aria-*` and headings correct; meaning not by colour alone
- [ ] No layout shift when data loads; layouts render `{children}`
- [ ] Copy is clear, sentence case, uses SpecSentinel's terms
- [ ] `pnpm typecheck` and `pnpm build` pass; `pnpm structure` (and `pnpm api:coverage` if endpoints changed) run
