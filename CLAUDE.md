@AGENTS.md

# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

`specsentinel-client` is the frontend for SpecSentinel, a web app for authoring NONMEM dataset specifications. The backend API is the separate `specsentinel-server` repo, at `api.specsentinel.com/v1` (locally `http://localhost:8000/v1`).

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (Radix, nova style) · pnpm.

## Security: do not access secrets

- **Never read, open, print or paste `.env`, `.env.local` or any `.env*` file** (except `.env.example`). This is enforced by `.claude/settings.json`.
- Read `src/env.ts` to learn which variables exist.

## Commands

| Task | Command |
| --- | --- |
| Dev server | `pnpm dev` → http://localhost:3000 |
| Lint / type-check | `pnpm lint` / `pnpm typecheck` |
| Tests (Vitest + Testing Library, jsdom) | `pnpm test` (`pnpm test:watch` while working) |
| Real-browser tests (Playwright; dev servers and Mailpit running) | `pnpm test:e2e` (signs up throwaway `e2e-…@example.com` accounts, verified through Mailpit; shared helpers in `e2e/helpers.ts`; each file deletes the project it creates). `e2e/reviewFlow.spec.ts` runs a whole review as two people. Set `E2E_SHOTS=<folder>` to save a screenshot of each step. Sign-up is limited to 5 an hour per IP, so several runs in a row hit it |
| Regenerate the API layer (backend running) | `pnpm gen:api` |
| Production build | `pnpm build` |
| Add a shadcn component | `pnpm dlx shadcn@latest add <name>` |
| Regenerate project-structure.ini | `pnpm structure` |
| Update API_COVERAGE.md (backend running) | `pnpm api:coverage` |

Run `pnpm lint`, `pnpm typecheck` and `pnpm test` before considering work done. Tests sit next to what they test (`*.test.ts(x)`); add or update them with logic and components you change. **After adding, moving or removing any file or folder, run `pnpm structure`** so [project-structure.ini](project-structure.ini) stays current. **After using a new endpoint, or running `pnpm gen:api`, run `pnpm api:coverage`** so [API_COVERAGE.md](API_COVERAGE.md) shows which endpoints the frontend uses. Endpoints the UI must never call go in `NOT_FOR_THE_UI` in [scripts/api-coverage.mjs](scripts/api-coverage.mjs); endpoints called without generated code go in `DIRECT_USES`.

## Architecture

- **API layer:** the browser calls the API directly. [src/api/generated/](src/api/generated/) is produced by orval from the backend's `openapi.json` (`pnpm gen:api`) and **must never be edited by hand**:
  - `endpoints/<tag>/`: fetch functions and TanStack Query hooks (`useAuthLogin`, `useHealthHealth`…)
  - `models/`: TypeScript types
  - `zod/<tag>/`: Zod schemas with the backend's validation rules (`AuthLoginBody`…)
- **Requests:** every generated call goes through [src/lib/api/fetcher.ts](src/lib/api/fetcher.ts) (`apiFetch`). It sends cookies, refreshes the session once on 401 and throws `ApiError` (with the backend's `errorSources`). Show errors with `getApiErrorMessage`.
- **Auth:** the backend sets httpOnly cookies. Never read, decode or store tokens in the frontend.
  - Who's signed in: `useMe()` ([src/features/auth/hooks/useMe.ts](src/features/auth/hooks/useMe.ts)) returns the user or `null`. After sign-in/sign-up/verify, write the user into it with `queryClient.setQueryData(getAuthMeQueryKey(), user)`; sign out with `useLogout()`.
  - **Page access** is decided by the API's `signedIn` session-hint cookie (no credentials inside): [src/proxy.ts](src/proxy.ts) sends signed-out visitors from the signed-in area to `/login?next=…` and signed-in users away from auth pages; `RequireSignedIn` (in `AppShell`) and `RedirectIfSignedIn` (in the `(auth)` layout) do the same in the browser when a session ends or outlives the access cookie. Exception: `verify-email?token=` stays open to signed-in users. New pages: add them to `AUTH_ROUTES` or `PROTECTED_PREFIXES` in [src/lib/auth/routes.ts](src/lib/auth/routes.ts) **and** to `matcher` in `proxy.ts`. After sign-in, the default destination is `DEFAULT_AFTER_AUTH_PATH` (`/dashboard`).
  - Redirects after sign-in use `?next=` checked by `safeRedirectPath` ([src/lib/auth/redirect.ts](src/lib/auth/redirect.ts)); never redirect to an unchecked URL.
  - Branch on `ApiError.code` (e.g. `"email_not_verified"`, `"invalid_credentials"`, `"account_blocked"`), never on message text.
- **Projects → studies → specifications** (design: the server repo's `docs/design/specifications.md`): views in `src/features/projects/` and `src/features/specs/`. Show actions according to the item's `permissions` from the API (`edit`, `delete`…); the API still enforces them. After any create/update/delete call `useRefreshProjectData()` so counts, lists, breadcrumbs and recent specs stay consistent. Labels for dataset types, statuses and roles live in `src/features/specs/labels.ts`.
- **Programming** ([src/features/programming/](src/features/programming/)), approved versions only: `ProgrammersCard` on the version page (who's main/QC programmer; owners assign among people with access and see each one's counts) and the private workspace (`WorkspaceTable` at `…/versions/[version]/workspace`: the full table ("All variables") and, below it, a `GroupSection` per group, each under a `TableSection` heading (chevron to collapse, "Name (Rows n)", the group's menu, a thick line beneath; a group's name and line in its exact colour through `colorValue`, "All variables" neutral); every table is a `MarksTable`, which fits the page width (text wraps) with its header row sticking under the top bar (no scroll box or `overflow-hidden` around it, which would stop the sticky header). Select rows in any of them, Shift-click for a range; right-click opens `MarksMenu` on the selection, one row or many: status, colour, note, group (an existing one, `GroupDialog` for a new one, or remove from it), clear selection; a group's "•••" menu sets the status of all its rows, renames or recolours it, or deletes it; right-clicking an unselected row selects just it. A grouped row stays in the full table, with its group's marker by its number (`GroupMarker`: the layers icon filled in the group's colour, on the same line as the status dot, its name in a tooltip): same row, same marks. Each row shows its colour as a tint, its status as a coloured edge, and an indicator by its number opening status and note). Colours are always shown exactly as picked, never shaded or mixed (only the row background is a light tint); status colours are fixed, one colour per status: the badge's text colour, also used for its edge, dot and bar (`STATUSES` in `marks.ts`); row colours are 20 presets (`--mark-*` tokens, lighter in the dark theme, used through the written-out classes in `PRESETS`; a coloured row uses the colour as picked, `--mark-<name>-picked`, which no theme changes: 20% on white with dark text in both themes, `rowTint`; pickers show them ten to a row or column) or a custom `#rrggbb` that `reservedColorReason` keeps away from the status colours.
- **Compare versions**: `/specs/[specId]/versions/[version]/compare?base=N` (`CompareView`) shows what changed since another version (added, removed, changed and moved rows, renamed columns, output, sources, texts); `CompareLink` ("Compare with vN-1") links to it from the version page and, for a picked reviewer, the review panel.
- **Review** ([src/features/reviews/](src/features/reviews/)): `ReviewPanel` on the version page shows where a version stands (ready, in review, changes requested, approved) and the actions the signed-in user has there (submit with picked reviewers and/or reviewers invited by email through `AppEmailListField`, approve / request changes, withdraw; invitees who haven't accepted show as `invited`); `ReviewHistory` is its timeline. **Comments** ([src/features/comments/](src/features/comments/)): threads on a cell or a row, on the version page and in the table editor. `useVersionComments(version)` gives a page the counts, the `openPanel` function and the `panel` (render it once); `SpecDocument` and `EditableCell` show a `CommentMarker` per cell (it stops clicks reaching the cell), `CommentsButton` opens every thread; the panel is non-modal (no overlay; the page keeps `roomForPanel` beside it on wide screens), and the row menu has "Comment on row" in the editor. `useThreadActions` runs every change, refreshes the list and loads who can be @mentioned; `CommentForm` uses `MentionTextareaField` ("@" lists people; picked ids go in `mentionIds`), and a `?thread=` link opens and outlines that thread. The dashboard shows `WaitingReviewsCard` (versions waiting for your review) only when there are any. Exports: `ExportMenu` in `src/features/specs/components/`, downloading through `apiDownload`.
- **Notifications** ([src/features/notifications/](src/features/notifications/)): `NotificationBell` in the top bar (unread count polled every minute; opening an item marks it read and goes to its `path`). Mention emails (immediately, digest or never, and the digest interval) are chosen in Settings (`NotificationsSection`, `#notifications`); everything else is always emailed; the dashboard's `InvitationsCard` (`#invitations`) accepts invitations in the app. After changing notifications call `useRefreshNotifications()`. Where an accepted invitation leads: `acceptedPath` in `src/features/sharing/paths.ts`.
- **Forms:** use `AppForm` + `AppInputField` (or `AppPasswordField` for passwords: it has a show/hide button) + `AppSubmitButton` from [src/components/app-form](src/components/app-form/). Pass a generated Zod schema (extend it for form-only rules such as "passwords match"). API errors appear under the matching field automatically. Friendly Zod messages are set in [src/lib/zod.ts](src/lib/zod.ts).
- **Providers:** [src/providers/AppProviders.tsx](src/providers/AppProviders.tsx) (TanStack Query + toasts via `sonner`), wrapped once in the root layout.
- **Routing:** `src/app/` uses route groups, each with its own `layout.tsx`:
  - `(public)`: the navbar (`SiteHeader`) and footer for **every page outside the signed-in area**. Its pages: home, `/invitations/[token]` (an invitation: open to everyone, accepting needs the invited account), later terms/privacy.
    - `(public)/(auth)`: sign-up, sign-in and password pages, nested so they share the same navbar; its layout only adds the centred card. Forms and logic live in `src/features/auth/`.
  - `(app)`: the signed-in area in `AppShell` ([src/components/app-shell/](src/components/app-shell/)): shadcn sidebar + top bar. Pages: `/dashboard`, `/projects`, `/projects/[projectId]`, `/studies/[studyId]`, `/specs/[specId]` (versions table), `/specs/[specId]/versions/new` (wizard step 1), `/specs/[specId]/versions/[version]` (read-only) and `…/edit?step=output|sources|table` (the setup wizard: full pages with the shared `Stepper`, each step saved as you go), `/settings`. Breadcrumbs show in the top bar: a page renders `<AppBreadcrumbs items={…} />` (it draws nothing in place; `TopbarBreadcrumbs` folds the middle into "…" below xl and shows just the parent and page on phones); pages without them show their section's name. Sidebar items live in `APP_NAV` in `app-shell/navigation.ts` (mark unbuilt pages `soon: true`; restrict admin items with `permission`; `alsoMatches` keeps an item highlighted on related pages).

  Add a group only together with its layout. Page sections go in `src/components/marketing/`; components shared across groups go in `src/components/shared/`.
- **Env:** add variables to [src/env.ts](src/env.ts) and `.env.example`; import `env`, never `process.env`.

## Design

For any UI work, follow the **frontend-design skill** ([.claude/skills/frontend-design/SKILL.md](.claude/skills/frontend-design/SKILL.md)): principles, colour tokens, typography scale, spacing, components, states, data-heavy tables, accessibility, copy and the done-checklist. Design originally for SpecSentinel; don't copy code or design from other projects.

## Conventions

- **Commit every change, on the current branch.** When a change is finished and its checks pass, commit it in the repo it belongs to: frontend changes in this repo (specsentinel-client), backend changes in specsentinel-server; a change touching both gets one commit in each. Commit to whatever branch is checked out: never create, switch or merge branches (the user makes their own) and never push unless asked. Stage only the files of that change, never `.env*` files.
- **Remove what a change makes unnecessary.** When an approach or feature changes, delete the code it no longer needs in the same change: unused components, helpers, constants, schemas, API fields and endpoints, tests, docs, and dummy or placeholder code. Search for the old names before finishing; stored data that loses a field gets a migration. Leftovers are a bug, not a cleanup for later.
- **No duplicate code: make it reusable.** When markup, styling (long class strings), logic or structure would appear a second time, extract a reusable component, hook or helper and use it everywhere (client: `src/components/shared/` when used across features, the feature's `components/` within one; server: a shared function or module). Look for an existing one before writing new code.

- `src/components/ui/` holds shadcn components. They're our code: edit them freely.
- **Every button shows a pointer cursor** (and disabled ones a not-allowed cursor). This is set globally in `globals.css` (`@layer base`), so don't add `cursor-pointer` per component; anything clickable that isn't a `<button>`/link must use `role="button"` to get it.
- **Layouts never hold back `{children}`** (no "show a spinner until the user loads" around the page). Next.js prerenders every route into a static shell for instant navigation; a layout that swaps the page for a fallback makes Next drop the page ("segment dropped from rendering"). Render the frame and the page always; let only the parts that need data show skeletons. Don't silence it with `export const instant = false`.
- **Anything that reads the URL** (`usePathname`, `useParams`, `useSearchParams`) must sit inside `<Suspense>` with a fallback: dynamic routes like `/projects/[projectId]` don't know their URL while prerendering. Pages wrap their view (`<Suspense fallback={<PageSkeleton/>}>`); shared chrome (sidebar highlight, top bar title) has its own small boundaries. Guards read `window.location` inside effects instead.
- **No `Math.random()`, `Date.now()` or `new Date()` while rendering**: server and browser would differ, and prerendering fails. Compute them in effects or event handlers (or use a fixed value).
- Use the `@/` import alias, not deep relative paths.
- **Colours come only from [src/app/globals.css](src/app/globals.css)** (palette: "Clinical Teal", light on `:root`, dark on `.dark`). Use token classes: `bg-background`, `text-foreground`, `bg-primary`, `text-muted-foreground`, `border-border`, `text-destructive`, `bg-success`/`bg-warning`/`bg-info` (+ `-foreground`), and for spec review states `bg-status-draft`, `bg-status-review`, `bg-status-approved`, `bg-status-changes` (+ `text-status-*-foreground`).
  - Never use hex/rgb/hsl/oklch values or Tailwind palette classes (`bg-teal-600`, `text-white`…) in code. ESLint enforces this (`no-restricted-syntax` in [eslint.config.mjs](eslint.config.mjs)).
  - shadcn components sometimes ship palette colours (e.g. `bg-black/10` on overlays): after `shadcn add`, run `pnpm lint` and swap them for tokens (`bg-overlay` for backdrops).
  - Need a new colour? Add a token to `globals.css` (both `:root` and `.dark`, plus a `--color-*` entry in `@theme inline`), then use its class.
  - Dark mode follows the user's system via next-themes ([src/providers/ThemeProvider.tsx](src/providers/ThemeProvider.tsx)) until they use the header switch ([ThemeToggle](src/components/shared/ThemeToggle.tsx)), which remembers their choice. Check both modes.
