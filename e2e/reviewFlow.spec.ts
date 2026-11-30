import { type BrowserContext, expect, type Page, test } from "@playwright/test";

import { API, buildSpec, e2eEmail, headers, ok, signUp } from "./helpers";

/**
 * One review from start to finish in a real browser, as two people: the owner invites a
 * reviewer by email (who has no account yet), the reviewer comments on a cell with an
 * @mention and requests changes, the owner replies, resolves and resubmits from the bell,
 * the reviewer approves and the owner downloads the PDF. Needs the dev servers and Mailpit.
 *
 * Set E2E_SHOTS to a folder to save a screenshot of each step there.
 */

test.describe.configure({ mode: "serial" });

let owner: { context: BrowserContext; page: Page };
let reviewer: { context: BrowserContext; page: Page };
let projectId: string;
let versionPath: string;
const reviewerEmail = e2eEmail("reviewer");

/** The review panel's notice (a status) whose text matches. */
/** The version's header card (its status badge shows where it stands in review). */
function header(page: Page) {
  return page.getByRole("region", { name: /SPEC-1001-PPK-v1/ });
}

async function shot(page: Page, name: string) {
  const folder = process.env.E2E_SHOTS;
  if (folder) await page.screenshot({ path: `${folder}/${name}.png`, fullPage: true });
}

test.beforeAll(async ({ browser }) => {
  owner = await signUp(browser, "E2E Owner");
  const built = await buildSpec(owner.context.request);
  projectId = built.projectId;
  versionPath = `/specs/${built.specId}/versions/1`;
});

test.afterAll(async () => {
  if (projectId) await owner.context.request.delete(`${API}/projects/${projectId}`, { headers });
  await owner?.context.close();
  await reviewer?.context.close();
});

test("the owner submits for review, inviting a reviewer by email", async () => {
  const { page } = owner;
  await page.goto(versionPath);
  await expect(page.getByRole("button", { name: "Submit for review" })).toBeVisible({ timeout: 90_000 });
  await page.getByRole("button", { name: "Submit for review" }).click();

  const dialog = page.getByRole("dialog");
  const invite = dialog.getByLabel("Invite reviewers by email");
  await invite.fill(reviewerEmail);
  await invite.press("Enter");
  await expect(dialog.getByText(reviewerEmail)).toBeVisible();
  await dialog.getByLabel("Change note (optional)").fill("First version");
  await shot(page, "01-submit-dialog");
  await dialog.getByRole("button", { name: "Submit for review" }).click();

  await expect(header(page)).toContainText("In review");
  // Who was asked is in the review history
  await page.getByRole("tab", { name: "Review history" }).click();
  await expect(page.getByRole("tabpanel")).toContainText(`Invited, not accepted yet: ${reviewerEmail}`);
  await shot(page, "02-in-review");
});

test("the reviewer signs up, accepts on the dashboard and lands on the version", async ({ browser }) => {
  reviewer = await signUp(browser, "E2E Reviewer", reviewerEmail);
  const { page } = reviewer;
  await page.goto("/dashboard");
  const invitations = page.locator("#invitations");
  await expect(invitations.getByText(/SPEC-1001-PPK/)).toBeVisible({ timeout: 90_000 });
  await shot(page, "03-dashboard-invitation");
  await invitations.getByRole("button", { name: "Accept" }).click();

  await expect(page).toHaveURL((url) => url.pathname === versionPath);
  await expect(header(page).getByRole("button", { name: "Approve" })).toBeVisible();
});

test("the reviewer comments on a cell, mentioning the owner, and requests changes", async () => {
  const { page } = reviewer;
  await page.getByRole("cell", { name: "ID" }).first().hover();
  await page.getByRole("button", { name: "Comment on Row 1 (ID) · Variable" }).click();

  const panel = page.getByRole("dialog", { name: "Comments" });
  const field = panel.getByRole("combobox", { name: "Comment" });
  await field.pressSequentially("@E2E O");
  await expect(page.getByRole("option", { name: /E2E Owner/ })).toBeVisible();
  await shot(page, "04-mention-list");
  await field.press("Enter");
  await field.pressSequentially("is ID unique per subject?");
  await panel.getByRole("button", { name: "Comment", exact: true }).click();
  await expect(panel.getByText("is ID unique per subject?")).toBeVisible();
  await expect(panel.getByText("@E2E Owner")).toBeVisible();
  await shot(page, "05-thread");
  await panel.getByRole("button", { name: "Close" }).click();

  // The open comment is enough: no general comment needed
  await page.getByRole("button", { name: "Request changes" }).click();
  const dialog = page.getByRole("dialog", { name: /Request changes to/ });
  await expect(dialog.getByText(/1 open comment on the table/)).toBeVisible();
  await dialog.getByRole("button", { name: "Request changes" }).click();
  await expect(header(page)).toContainText("Changes requested");
});

test("the owner opens the bell, replies, resolves and submits again", async () => {
  const { page } = owner;
  await page.goto("/dashboard");
  const bell = page.getByRole("button", { name: /Notifications, \d+ unread/ });
  await expect(bell).toBeVisible({ timeout: 90_000 });
  await bell.click();
  await expect(page.getByText(/E2E Reviewer mentioned you on SPEC-1001-PPK-v1/)).toBeVisible();
  await shot(page, "06-bell");
  await page.getByRole("button", { name: /E2E Reviewer mentioned you/ }).click();

  // The mention opens that thread
  const panel = page.getByRole("dialog", { name: "Comments" });
  await expect(panel.getByText("is ID unique per subject?")).toBeVisible({ timeout: 90_000 });
  await panel.getByRole("button", { name: "Reply" }).click();
  await panel.getByRole("combobox", { name: "Reply" }).fill("Yes, one per subject.");
  await panel.getByRole("button", { name: "Reply" }).click();
  await expect(panel.getByText("Yes, one per subject.")).toBeVisible();
  await panel.getByRole("button", { name: "Resolve" }).click();
  await expect(panel.getByText(/Resolved by E2E Owner/)).toBeVisible();
  await shot(page, "07-resolved");
  await panel.getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: "Submit again" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("checkbox", { name: /E2E Reviewer/ })).toBeChecked();
  await dialog.getByRole("button", { name: "Submit for review" }).click();
  await expect(header(page)).toContainText("In review");
});

test("the reviewer approves, and the owner downloads the PDF", async () => {
  const { page } = reviewer;
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "Review", exact: true })).toBeVisible({ timeout: 90_000 });
  await shot(page, "08-dashboard-waiting");
  await page.getByRole("link", { name: "Review", exact: true }).click();
  await page.getByRole("button", { name: "Approve" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Approve" }).click();
  await expect(header(page)).toContainText("Approved");

  const ownerPage = owner.page;
  await ownerPage.goto(versionPath);
  await expect(header(ownerPage)).toContainText("Approved", { timeout: 90_000 });
  await shot(ownerPage, "09-approved");
  await ownerPage.getByRole("button", { name: "Export" }).click();
  const download = ownerPage.waitForEvent("download");
  await ownerPage.getByRole("menuitem", { name: /PDF/ }).click();
  expect((await download).suggestedFilename()).toBe("SPEC-1001-PPK-v1.pdf");
});

test("the owner starts v2, changes it, and compares it with v1", async () => {
  const { page, context } = owner;
  const specId = versionPath.split("/")[2];
  const v2 = await ok(await context.request.post(`${API}/specs/${specId}/versions/next`, { headers, data: {} }));
  const [variable, label] = v2.columns.map((column: { id: string }) => column.id);
  const [idRow, timeRow] = v2.rows.map((row: { id: string }) => row.id);
  const rows = `${API}/specs/${specId}/versions/2/rows`;
  await ok(await context.request.patch(`${rows}/${idRow}`, { headers, data: { values: { [label]: "Subject" } } }));
  await ok(await context.request.delete(`${rows}/${timeRow}`, { headers }));
  await ok(await context.request.post(rows, { headers, data: { values: { [variable]: "DV" } } }));

  await page.goto(`/specs/${specId}/versions/2`);
  await page.getByRole("link", { name: "Compare with v1" }).click();
  const summary = page.getByRole("list", { name: "Summary of the changes" });
  await expect(summary).toContainText("1 row added", { timeout: 90_000 });
  await expect(summary).toContainText("1 row removed");
  await expect(summary).toContainText("1 row changed");
  await expect(page.getByRole("table").getByText("Subject")).toBeVisible();
  await shot(page, "10-compare");
});
