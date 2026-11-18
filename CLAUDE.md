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
| Regenerate the API layer (backend running) | `pnpm gen:api` |
| Production build | `pnpm build` |
| Add a shadcn component | `pnpm dlx shadcn@latest add <name>` |
| Regenerate project-structure.ini | `pnpm structure` |

Run `pnpm lint` and `pnpm typecheck` before considering work done. **After adding, moving or removing any file or folder, run `pnpm structure`** so [project-structure.ini](project-structure.ini) stays current.

## Architecture

- **API layer:** the browser calls the API directly. [src/api/generated/](src/api/generated/) is produced by orval from the backend's `openapi.json` (`pnpm gen:api`) and **must never be edited by hand**:
  - `endpoints/<tag>/`: fetch functions and TanStack Query hooks (`useAuthLogin`, `useHealthHealth`…)
  - `models/`: TypeScript types
  - `zod/<tag>/`: Zod schemas with the backend's validation rules (`AuthLoginBody`…)
- **Requests:** every generated call goes through [src/lib/api/fetcher.ts](src/lib/api/fetcher.ts) (`apiFetch`). It sends cookies, refreshes the session once on 401 and throws `ApiError` (with the backend's `errorSources`). Show errors with `getApiErrorMessage`.
- **Auth:** the backend sets httpOnly cookies. Never read, decode or store tokens in the frontend.
  - Who's signed in: `useMe()` ([src/features/auth/hooks/useMe.ts](src/features/auth/hooks/useMe.ts)) returns the user or `null`. After sign-in/sign-up/verify, write the user into it with `queryClient.setQueryData(getAuthMeQueryKey(), user)`; sign out with `useLogout()`.
  - **Signed-in users can't open auth pages** (login, register, verify-email, forgot/reset password): [src/proxy.ts](src/proxy.ts) redirects when the access cookie exists, and `RedirectIfSignedIn` in the `(auth)` layout catches longer sessions in the browser. Exception: `verify-email?token=` (people verify while signed in when verification is optional). New auth pages: add them to `AUTH_ROUTES` in [src/lib/auth/routes.ts](src/lib/auth/routes.ts) **and** to `matcher` in `proxy.ts`.
  - Redirects after sign-in use `?next=` checked by `safeRedirectPath` ([src/lib/auth/redirect.ts](src/lib/auth/redirect.ts)); never redirect to an unchecked URL.
  - Branch on `ApiError.code` (e.g. `"email_not_verified"`, `"invalid_credentials"`, `"account_blocked"`), never on message text.
- **Forms:** use `AppForm` + `AppInputField` (or `AppPasswordField` for passwords: it has a show/hide button) + `AppSubmitButton` from [src/components/app-form](src/components/app-form/). Pass a generated Zod schema (extend it for form-only rules such as "passwords match"). API errors appear under the matching field automatically. Friendly Zod messages are set in [src/lib/zod.ts](src/lib/zod.ts).
- **Providers:** [src/providers/AppProviders.tsx](src/providers/AppProviders.tsx) (TanStack Query + toasts via `sonner`), wrapped once in the root layout.
- **Routing:** `src/app/` uses route groups, each with its own `layout.tsx`:
  - `(public)`: the navbar (`SiteHeader`) and footer for **every page outside the signed-in area**. Its pages: home, later terms/privacy.
    - `(public)/(auth)`: sign-up, sign-in and password pages, nested so they share the same navbar; its layout only adds the centred card. Forms and logic live in `src/features/auth/`.
  - `(app)`: the signed-in area (dashboard, specs, settings, admin) with its own sidebar layout (create with the first app page).

  Add a group only together with its layout. Page sections go in `src/components/marketing/`; components shared across groups go in `src/components/shared/`.
- **Env:** add variables to [src/env.ts](src/env.ts) and `.env.example`; import `env`, never `process.env`.

## Conventions

- `src/components/ui/` holds shadcn components. They're our code: edit them freely.
- **Every button shows a pointer cursor** (and disabled ones a not-allowed cursor). This is set globally in `globals.css` (`@layer base`), so don't add `cursor-pointer` per component; anything clickable that isn't a `<button>`/link must use `role="button"` to get it.
- Use the `@/` import alias, not deep relative paths.
- **Colours come only from [src/app/globals.css](src/app/globals.css)** (palette: "Clinical Teal", light on `:root`, dark on `.dark`). Use token classes: `bg-background`, `text-foreground`, `bg-primary`, `text-muted-foreground`, `border-border`, `text-destructive`, `bg-success`/`bg-warning`/`bg-info` (+ `-foreground`), and for spec review states `bg-status-draft`, `bg-status-review`, `bg-status-approved`, `bg-status-changes` (+ `text-status-*-foreground`).
  - Never use hex/rgb/hsl/oklch values or Tailwind palette classes (`bg-teal-600`, `text-white`…) in code. ESLint enforces this (`no-restricted-syntax` in [eslint.config.mjs](eslint.config.mjs)).
  - shadcn components sometimes ship palette colours (e.g. `bg-black/10` on overlays): after `shadcn add`, run `pnpm lint` and swap them for tokens (`bg-overlay` for backdrops).
  - Need a new colour? Add a token to `globals.css` (both `:root` and `.dark`, plus a `--color-*` entry in `@theme inline`), then use its class.
  - Dark mode follows the user's system via next-themes ([src/providers/ThemeProvider.tsx](src/providers/ThemeProvider.tsx)) until they use the header switch ([ThemeToggle](src/components/shared/ThemeToggle.tsx)), which remembers their choice. Check both modes.
