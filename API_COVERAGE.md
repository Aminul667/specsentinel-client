# API coverage

Which SpecSentinel API endpoints the frontend uses. Generated on 2026-11-30 by `pnpm api:coverage`; don't edit by hand.

**90 of 90** endpoints meant for the UI are used. 2 are backend-only. Paths under "Used in" are relative to `src/`.

For each endpoint's inputs and outputs, see the backend's interactive docs (`/docs`).

## health

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /health` | Liveness: the process is up. | ✅ Used | `components/marketing/ApiStatusCard.tsx` |
| `GET /health/ready` | Readiness: the database and Redis are reachable. | ➖ Not for the UI | Server readiness check for the hosting platform |

## auth

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `POST /v1/auth/signup` | Create an account. | ✅ Used | `features/auth/components/RegisterForm.tsx`<br>`features/auth/schema.ts` |
| `POST /v1/auth/verify-email` | Confirm the email with the token from the verification link, and sign in. | ✅ Used | `features/auth/components/VerifyEmail.test.tsx`<br>`features/auth/components/VerifyEmail.tsx` |
| `POST /v1/auth/resend-verification` | Send a new verification email. | ✅ Used | `features/auth/components/CheckEmail.tsx`<br>`features/auth/components/LoginForm.tsx`<br>`features/auth/components/ResendVerificationForm.tsx`<br>`features/dashboard/components/DashboardView.tsx`<br>`features/settings/components/ProfileSection.tsx` |
| `POST /v1/auth/login` | Sign in with email and password; sets the auth cookies. | ✅ Used | `features/auth/components/LoginForm.tsx` |
| `POST /v1/auth/forgot-password` | Email a password-reset link. | ✅ Used | `features/auth/components/ForgotPasswordForm.tsx` |
| `POST /v1/auth/reset-password` | Set a new password using the token from the reset email. | ✅ Used | `features/auth/components/ResetPasswordForm.tsx`<br>`features/auth/schema.ts` |
| `POST /v1/auth/change-password` | Change password. | ✅ Used | `features/settings/components/PasswordSection.tsx`<br>`features/settings/schema.ts` |
| `POST /v1/auth/set-password` | Add a password to an account that signs in with Google only. | ✅ Used | `features/settings/components/PasswordSection.tsx`<br>`features/settings/schema.ts` |
| `POST /v1/auth/refresh` | Exchange the refresh-token cookie for a new token pair. | ✅ Used | `lib/api/fetcher.ts (automatic, when a request gets 401)` |
| `POST /v1/auth/logout` | Revoke this device's session and clear the cookies. | ✅ Used | `features/auth/hooks/useLogout.ts` |
| `GET /v1/auth/me` | The signed-in user: profile, linked sign-in providers and permissions. | ✅ Used | `features/auth/components/LoginForm.tsx`<br>`features/auth/components/RegisterForm.tsx`<br>`features/auth/components/ResetPasswordForm.tsx`<br>`features/auth/components/VerifyEmail.test.tsx`<br>`features/auth/components/VerifyEmail.tsx`<br>`features/auth/hooks/useLogout.ts`<br>`features/auth/hooks/useMe.ts`<br>`features/settings/components/PasswordSection.tsx`<br>`features/settings/components/ProfilePhoto.tsx`<br>`features/settings/components/ProfileSection.tsx`<br>`features/settings/components/SignInMethodsSection.tsx`<br>`providers/QueryProvider.tsx` |
| `GET /v1/auth/google/login` | Start Google sign-in (also used for sign-up). | ✅ Used | `features/auth/components/GoogleButton.tsx` |
| `DELETE /v1/auth/google` | Unlink Google from the account (only if a password is set). | ✅ Used | `features/settings/components/SignInMethodsSection.tsx` |

## users

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `PATCH /v1/users/me` | Update the current user's profile. | ✅ Used | `features/settings/components/ProfileSection.tsx` |
| `PUT /v1/users/me/image` | Upload your profile image (JPEG, PNG or WebP, up to 5 MB). | ✅ Used | `features/settings/components/ProfilePhoto.tsx` |
| `DELETE /v1/users/me/image` | Remove your profile image: your initials show instead. | ✅ Used | `features/settings/components/ProfilePhoto.tsx` |

## workspaces

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/workspaces` | Workspaces the current user belongs to (for now: their personal workspace). | ➖ Not for the UI | Hidden until organizations exist; projects belong to your personal workspace |

## projects

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/projects` | Projects you can see. | ✅ Used | `features/dashboard/components/ProjectsCard.tsx`<br>`features/projects/components/ProjectsView.test.tsx`<br>`features/projects/components/ProjectsView.tsx` |
| `POST /v1/projects` | Create a project in your workspace. | ✅ Used | `features/projects/components/ProjectFormDialog.tsx`<br>`features/projects/schema.ts` |
| `GET /v1/projects/{project_id}` | A project's details, with your role and permissions on it. | ✅ Used | `features/projects/components/ProjectView.tsx` |
| `PATCH /v1/projects/{project_id}` | Change a project's title, compound, indication or description (needs edit permission). | ✅ Used | `features/projects/components/ProjectFormDialog.tsx`<br>`features/projects/schema.ts` |
| `DELETE /v1/projects/{project_id}` | Delete a project with its studies and specifications (owners only). | ✅ Used | `features/projects/components/ProjectsView.test.tsx`<br>`features/projects/components/ProjectsView.tsx`<br>`features/projects/components/ProjectView.tsx` |
| `PUT /v1/projects/{project_id}/status` | Complete a project (it becomes read-only) or re-open a completed one (owners only). | ✅ Used | `features/projects/components/ProjectsView.test.tsx`<br>`features/projects/components/StatusToggle.test.tsx`<br>`features/projects/components/StatusToggle.tsx` |

## studies

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/projects/{project_id}/studies` | The studies you can see in a project, ordered by study number. | ✅ Used | `features/projects/components/StudiesTable.tsx` |
| `POST /v1/projects/{project_id}/studies` | Add a study to a project (needs edit permission on the project). | ✅ Used | `features/projects/components/StudyFormDialog.tsx`<br>`features/projects/schema.ts` |
| `GET /v1/studies/{study_id}` | A study's details, its project, and your role and permissions on it. | ✅ Used | `features/projects/components/StudyView.tsx` |
| `PATCH /v1/studies/{study_id}` | Change a study's title, phase or description (needs edit permission). | ✅ Used | `features/projects/components/StudyFormDialog.tsx`<br>`features/projects/schema.ts` |
| `DELETE /v1/studies/{study_id}` | Delete a study with its specifications (owners only). | ✅ Used | `features/projects/components/StudiesTable.tsx`<br>`features/projects/components/StudyView.tsx` |
| `PUT /v1/studies/{study_id}/status` | Complete a study (it becomes read-only) or re-open a completed one (owners only). | ✅ Used | `features/projects/components/StatusToggle.test.tsx`<br>`features/projects/components/StatusToggle.tsx` |

## specs

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/studies/{study_id}/specs` | The specifications you can see in a study, each with its versions (newest first). | ✅ Used | `features/specs/components/SpecsTable.tsx` |
| `POST /v1/studies/{study_id}/specs` | Create a specification in a study: its name and first version's number (spec-1001, 1). | ✅ Used | `features/specs/components/SpecFormDialog.tsx` |
| `GET /v1/specs/recent` | Recently updated specifications you can see, across all projects (for the dashboard). | ✅ Used | `features/dashboard/components/QuickLinksCard.tsx`<br>`features/dashboard/components/RecentSpecsCard.tsx` |
| `GET /v1/specs/{spec_id}` | A specification with its versions, study and project, and your role on it. | ✅ Used | `features/specs/components/CompareView.test.tsx`<br>`features/specs/components/CompareView.tsx`<br>`features/specs/components/SpecActionsMenu.tsx`<br>`features/specs/components/SpecRedirect.tsx`<br>`features/specs/components/VersionPages.tsx` |
| `PATCH /v1/specs/{spec_id}` | Rename a specification (needs edit permission); its versions' names follow. | ✅ Used | `features/specs/components/SpecFormDialog.tsx` |
| `DELETE /v1/specs/{spec_id}` | Delete a specification and its versions (owners only). | ✅ Used | `features/specs/components/SpecActionsMenu.tsx`<br>`features/specs/components/SpecsTable.tsx` |
| `POST /v1/specs/{spec_id}/versions` | Create a specification's v1 as a draft, from its output dataset (setup step 1). | ✅ Used | `features/specs/components/VersionPages.tsx`<br>`features/specs/content.ts` |
| `POST /v1/specs/{spec_id}/versions/next` | Start the next version as a draft copy of the latest one, once that is approved. | ✅ Used | `features/specs/components/NewVersionDialog.tsx` |
| `DELETE /v1/specs/{spec_id}/versions/{number}` | Delete the latest version while it's a draft or has changes requested (owners only). | ✅ Used | `features/specs/components/SpecsTable.tsx` |
| `GET /v1/specs/{spec_id}/versions/{number}` | One version of a specification with its content. | ✅ Used | `features/specs/components/TableStep.tsx`<br>`features/specs/components/VersionPages.tsx`<br>`features/specs/components/WorkspaceView.test.tsx`<br>`features/specs/components/WorkspaceView.tsx` |
| `GET /v1/specs/{spec_id}/versions/{number}/compare` | What changed between two versions: output, sources, columns, rows and cells, texts. | ✅ Used | `features/specs/components/CompareView.test.tsx`<br>`features/specs/components/CompareView.tsx` |
| `PUT /v1/specs/{spec_id}/versions/{number}/output` | Replace a draft version's output dataset. | ✅ Used | `features/specs/components/VersionPages.tsx` |
| `PUT /v1/specs/{spec_id}/versions/{number}/sources` | Replace a draft version's source datasets (at least one). | ✅ Used | `features/specs/components/VersionPages.tsx`<br>`features/specs/content.ts` |
| `PUT /v1/specs/{spec_id}/versions/{number}/columns` | Replace a draft version's specification table columns, in order (new ones get an id). | ✅ Used | `features/specs/components/TableStep.tsx` |
| `POST /v1/specs/{spec_id}/versions/{number}/rows` | Add a row (a variable) to a draft's specification table: empty, or a copy of another. | ✅ Used | `features/specs/components/TableStep.tsx` |
| `PATCH /v1/specs/{spec_id}/versions/{number}/rows` | Set cells in many rows and add rows at the end, in one save (e.g. | ✅ Used | `features/specs/components/TableStep.tsx` |
| `PATCH /v1/specs/{spec_id}/versions/{number}/rows/{row_id}` | Set some cells of a row by column id ("" empties one); returns just that row. | ✅ Used | `features/specs/components/TableStep.tsx` |
| `DELETE /v1/specs/{spec_id}/versions/{number}/rows/{row_id}` | Delete a row and its values. | ✅ Used | `features/specs/components/TableStep.tsx` |
| `POST /v1/specs/{spec_id}/versions/{number}/rows/{row_id}/move` | Move a row to another position (0 = first). | ✅ Used | `features/specs/components/TableStep.tsx` |
| `PUT /v1/specs/{spec_id}/versions/{number}/texts` | Set the rich text shown before and/or after the specification table ("" removes it). | ✅ Used | `features/specs/components/TableStep.tsx` |

## sharing

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/{place}/{place_id}/members` | Who has access to a project, study or specification, and (for owners) open invitations. | ✅ Used | `features/sharing/components/ShareDialog.tsx` |
| `POST /v1/{place}/{place_id}/invitations` | Invite someone by email with a role (owners only). | ✅ Used | `features/sharing/components/ShareDialog.tsx` |
| `PATCH /v1/{place}/{place_id}/members/{member_id}` | Change someone's role (owners only; the last owner stays an owner). | ✅ Used | `features/sharing/components/ShareDialog.tsx` |
| `DELETE /v1/{place}/{place_id}/members/{member_id}` | Take someone's access away (owners), or leave (yourself). | ✅ Used | `features/sharing/components/ShareDialog.tsx` |
| `GET /v1/invitations/mine` | Open invitations to your (verified) email address, newest first. | ✅ Used | `features/dashboard/components/InvitationsCard.test.tsx`<br>`features/dashboard/components/InvitationsCard.tsx` |
| `POST /v1/invitations/{invitation_id}/accept` | Accept one of your invitations in the app, without its email link. | ✅ Used | `features/dashboard/components/InvitationsCard.test.tsx`<br>`features/dashboard/components/InvitationsCard.tsx` |
| `DELETE /v1/invitations/{invitation_id}` | Cancel an invitation that hasn't been accepted (owners only). | ✅ Used | `features/sharing/components/ShareDialog.tsx` |
| `GET /v1/invitations/token/{token}` | What an invitation link is for, and whether it can still be used. | ✅ Used | `features/sharing/components/InvitationView.test.tsx`<br>`features/sharing/components/InvitationView.tsx` |
| `POST /v1/invitations/token/{token}/accept` | Accept an invitation as the signed-in user, whose verified email must be the invited one. | ✅ Used | `features/sharing/components/InvitationView.test.tsx`<br>`features/sharing/components/InvitationView.tsx` |

## exports

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/specs/{spec_id}/versions/{number}/export` | Download a version as Excel (`xlsx`) or Word (`docx`); drafts are marked as not approved. | ✅ Used | `features/specs/components/ExportMenu.tsx` |

## reviews

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/reviews/waiting` | Versions waiting for your review (you were picked and haven't decided), oldest first. | ✅ Used | `features/dashboard/components/WaitingReviewsCard.test.tsx`<br>`features/dashboard/components/WaitingReviewsCard.tsx` |
| `GET /v1/specs/{spec_id}/reviewers` | Who can be asked to review this specification (review permission on it, not you). | ✅ Used | `features/reviews/components/SubmitReviewDialog.test.tsx`<br>`features/reviews/components/SubmitReviewDialog.tsx`<br>`features/reviews/useReviewActions.test.tsx` |
| `POST /v1/specs/{spec_id}/versions/{number}/submit` | Submit a version for review to reviewers picked or invited by email; read-only meanwhile. | ✅ Used | `features/reviews/components/SubmitReviewDialog.test.tsx`<br>`features/reviews/components/SubmitReviewDialog.tsx`<br>`features/reviews/useReviewActions.test.tsx` |
| `POST /v1/specs/{spec_id}/versions/{number}/withdraw` | Take a version back from review (its submitter or an owner); it becomes a draft again. | ✅ Used | `features/reviews/useReviewActions.test.tsx`<br>`features/reviews/useReviewActions.tsx` |
| `POST /v1/specs/{spec_id}/versions/{number}/decision` | Approve a version in review, or request changes with a comment (a picked reviewer). | ✅ Used | `features/reviews/components/DecisionDialog.tsx`<br>`features/reviews/useReviewActions.test.tsx` |

## comments

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/specs/{spec_id}/mentionable` | Who you can @mention in comments on this specification (everyone who can see it). | ✅ Used | `features/comments/useThreadActions.ts`<br>`features/programming/components/ProgrammersPanel.tsx` |
| `GET /v1/specs/{spec_id}/versions/{number}/threads` | The version's comment threads, open and resolved, oldest first. | ✅ Used | `features/comments/useThreadActions.ts`<br>`features/comments/useVersionComments.tsx`<br>`features/reviews/useReviewActions.test.tsx`<br>`features/reviews/useReviewActions.tsx` |
| `POST /v1/specs/{spec_id}/versions/{number}/threads` | Comment on a cell or a row of the table, starting a thread (not on approved versions). | ✅ Used | `features/comments/useThreadActions.ts` |
| `POST /v1/specs/{spec_id}/versions/{number}/threads/{thread_id}/comments` | Reply in an open thread (people mentioned are emailed). | ✅ Used | `features/comments/components/CommentForm.tsx`<br>`features/comments/useThreadActions.ts` |
| `PATCH /v1/specs/{spec_id}/versions/{number}/threads/{thread_id}/comments/{comment_id}` | Edit your own comment in an open thread; it shows as edited (people newly mentioned are emailed). | ✅ Used | `features/comments/useThreadActions.ts` |
| `POST /v1/specs/{spec_id}/versions/{number}/threads/{thread_id}/resolve` | Mark a thread resolved (anyone who can comment). | ✅ Used | `features/comments/useThreadActions.ts` |
| `POST /v1/specs/{spec_id}/versions/{number}/threads/{thread_id}/reopen` | Open a resolved thread again (anyone who can comment). | ✅ Used | `features/comments/useThreadActions.ts` |

## notifications

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/notifications` | Your latest notifications (newest first; all, unread or read), with how many are unread. | ✅ Used | `features/dashboard/components/RecentActivityCard.tsx`<br>`features/notifications/components/NotificationBell.test.tsx`<br>`features/notifications/components/NotificationBell.tsx` |
| `GET /v1/notifications/unread-count` | How many of your notifications are unread (cheap to poll for the bell). | ✅ Used | `features/notifications/components/NotificationBell.test.tsx`<br>`features/notifications/components/NotificationBell.tsx` |
| `POST /v1/notifications/{notification_id}/read` | Mark one of your notifications read (it then stays out of your digest). | ✅ Used | `features/notifications/components/NotificationBell.test.tsx`<br>`features/notifications/components/NotificationRow.tsx` |
| `POST /v1/notifications/read-all` | Mark all your notifications read. | ✅ Used | `features/notifications/components/NotificationBell.test.tsx`<br>`features/notifications/components/NotificationBell.tsx` |
| `GET /v1/notifications/settings` | How you get mention emails (everything else is emailed straight away). | ✅ Used | `features/settings/components/NotificationsSection.test.tsx`<br>`features/settings/components/NotificationsSection.tsx` |
| `PUT /v1/notifications/settings` | Choose mention emails immediately, in a digest or never, and how often digests come. | ✅ Used | `features/settings/components/NotificationsSection.test.tsx`<br>`features/settings/components/NotificationsSection.tsx` |

## programming

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/specs/{spec_id}/versions/{number}/workspace` | Your own private marks on an approved version: each variable's status, colour and note. | ✅ Used | `features/programming/components/WorkspaceTable.tsx`<br>`features/specs/components/WorkspaceView.test.tsx`<br>`features/specs/components/WorkspaceView.tsx` |
| `PATCH /v1/specs/{spec_id}/versions/{number}/workspace/marks` | Set the status, colour, note or group of rows in your own workspace (fields left out are kept). | ✅ Used | `features/programming/components/WorkspaceTable.tsx`<br>`features/specs/components/WorkspaceView.test.tsx` |
| `POST /v1/specs/{spec_id}/versions/{number}/workspace/groups` | Create a group in your own workspace (a name and a colour), optionally with rows in it. | ✅ Used | `features/programming/components/GroupDialog.tsx`<br>`features/programming/components/WorkspaceTable.tsx`<br>`features/specs/components/WorkspaceView.test.tsx` |
| `PATCH /v1/specs/{spec_id}/versions/{number}/workspace/groups/{group_id}` | Rename or recolour one of your groups. | ✅ Used | `features/programming/components/WorkspaceTable.tsx`<br>`features/specs/components/WorkspaceView.test.tsx` |
| `DELETE /v1/specs/{spec_id}/versions/{number}/workspace/groups/{group_id}` | Delete one of your groups: its rows stay in your workspace, no longer grouped. | ✅ Used | `features/programming/components/WorkspaceTable.tsx`<br>`features/specs/components/WorkspaceView.test.tsx` |
| `GET /v1/specs/{spec_id}/versions/{number}/assignments` | Who is assigned to an approved version as main and QC programmer (owners also see each one's progress counts). | ✅ Used | `features/programming/components/ProgrammersPanel.tsx`<br>`features/specs/components/VersionStats.test.tsx`<br>`features/specs/components/VersionStats.tsx` |
| `PUT /v1/specs/{spec_id}/versions/{number}/assignments` | Choose the main and QC programmers (owners only), among people who already have access. | ✅ Used | `features/programming/components/ProgrammersPanel.tsx` |

## admin

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/admin/stats` | The platform's numbers (admins only): users, how much content (counts only, never names or contents) and sign-ups per day over the last 30 days. | ✅ Used | `features/admin/components/AdminUsersView.tsx`<br>`features/dashboard/components/PlatformStatsCard.tsx`<br>`features/dashboard/components/SignupsCard.tsx` |
| `GET /v1/admin/users` | All users (admins only). | ✅ Used | `features/admin/components/AdminUsersView.tsx`<br>`features/dashboard/components/NewUsersCard.tsx` |
| `PUT /v1/admin/users/{user_id}/status` | Block a user (signed out everywhere, can't sign in) or unblock them. | ✅ Used | `features/admin/components/AdminUsersView.tsx` |
| `PUT /v1/admin/users/{user_id}/role` | Change someone's account role: user, admin or super admin (super admins only). | ✅ Used | `features/admin/components/AdminUsersView.tsx` |
| `POST /v1/admin/users/{user_id}/resend-verification` | Email a new verification link to a user who hasn't verified their email yet. | ✅ Used | `features/admin/components/AdminUsersView.tsx` |

## dashboard

| Endpoint | What it does | Status | Used in |
| --- | --- | --- | --- |
| `GET /v1/dashboard/summary` | Your numbers for the dashboard: projects, specifications by status, reviews waiting for you, open threads you're mentioned in, and versions you program. | ✅ Used | `features/dashboard/components/MyStatsCard.tsx` |
