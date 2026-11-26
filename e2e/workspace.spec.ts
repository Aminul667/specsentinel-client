import { type BrowserContext, expect, type Page, test } from "@playwright/test";

import { API, buildSpec, e2eEmail, emailLink, headers, ok, signUp } from "./helpers";

/**
 * An approved version's programmers and private workspaces, in a real browser: the owner
 * assigns a programmer, who marks rows in their own workspace; the owner sees their counts.
 * Needs the dev servers and Mailpit. Set E2E_SHOTS to a folder to save screenshots.
 */

test.describe.configure({ mode: "serial" });

let owner: { context: BrowserContext; page: Page };
let programmer: { context: BrowserContext; page: Page };
let projectId: string;
let versionPath: string;

async function shot(page: Page, name: string) {
  const folder = process.env.E2E_SHOTS;
  if (folder) await page.screenshot({ path: `${folder}/${name}.png`, fullPage: true });
}

test.beforeAll(async ({ browser }) => {
  owner = await signUp(browser, "E2E Owner");
  const built = await buildSpec(owner.context.request);
  projectId = built.projectId;
  const spec = `${API}/specs/${built.specId}`;
  versionPath = `/specs/${built.specId}/versions/1`;

  // Share it with a reviewer, who approves it (through the API: the review itself is tested elsewhere)
  const email = e2eEmail("programmer");
  await ok(await owner.context.request.post(`${spec}/invitations`, { headers, data: { email, role: "reviewer" } }));
  programmer = await signUp(browser, "E2E Programmer", email);
  const token = await emailLink(programmer.context.request, email, /invitations\/([A-Za-z0-9_.-]+)/);
  await ok(await programmer.context.request.post(`${API}/invitations/token/${token}/accept`, { headers }));
  const [reviewer] = await ok(await owner.context.request.get(`${spec}/reviewers`));
  await ok(
    await owner.context.request.post(`${spec}/versions/1/submit`, {
      headers,
      data: { reviewerIds: [reviewer.userId] },
    }),
  );
  await ok(
    await programmer.context.request.post(`${spec}/versions/1/decision`, { headers, data: { decision: "approve" } }),
  );
});

test.afterAll(async () => {
  if (projectId) await owner.context.request.delete(`${API}/projects/${projectId}`, { headers });
  await owner?.context.close();
  await programmer?.context.close();
});

test("the owner assigns a programmer among the people with access", async () => {
  const { page } = owner;
  await page.goto(versionPath);
  await expect(page.getByRole("region", { name: "Main programmers" })).toContainText("Nobody yet.", {
    timeout: 90_000,
  });
  await page.getByRole("button", { name: "Assign programmers" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("group", { name: "Main programmers" }).getByText("E2E Programmer").click();
  await dialog
    .getByRole("group", { name: "QC programmers" })
    .getByText(/E2E Owner/)
    .click();
  await shot(page, "ws-01-assign");
  await dialog.getByRole("button", { name: "Save" }).click();
  // Owners see each one's progress
  const main = page.getByRole("region", { name: "Main programmers" });
  await expect(main).toContainText("E2E Programmer");
  await expect(main).toContainText("0 of 2 done");
});

test("the programmer marks rows in their own workspace", async () => {
  const { page } = programmer;
  // The assignment's notification leads to the workspace
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Notifications, \d+ unread/ }).click({ timeout: 90_000 });
  await page.getByRole("button", { name: /assigned you as main programmer/ }).click();
  await expect(page).toHaveURL((url) => url.pathname === `${versionPath}/workspace`);
  await expect(page.getByText("0 of 2 done")).toBeVisible({ timeout: 90_000 });

  // Click the first row, Shift-click the second: both selected
  await page.getByRole("row", { name: /ID/ }).click();
  await page.getByRole("row", { name: /TIME/ }).click({ modifiers: ["Shift"] });
  await expect(page.getByText("2 rows selected")).toBeVisible();
  await page.getByRole("button", { name: "Status" }).click();
  await page.getByRole("menuitem", { name: "Done" }).click();
  await expect(page.getByText("2 of 2 done")).toBeVisible();

  await page.getByRole("button", { name: "Colour" }).click();
  await page.getByRole("button", { name: "sky" }).click();
  await page.getByRole("button", { name: "Note" }).click();
  await page.getByRole("dialog").getByLabel("Note").fill("Check the units");
  await page.getByRole("dialog").getByRole("button", { name: "Save note" }).click();
  // The indicator by the row's number shows its status and note
  await page.getByRole("button", { name: "Row 1: Done, with a note" }).click();
  await expect(page.getByRole("dialog")).toContainText("Check the units");
  await shot(page, "ws-02-workspace");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Clear selection" }).click();
  // Its colour (a tint) and its status (a coloured edge)
  const row = page.getByRole("row", { name: /ID/ });
  await expect(row).toHaveClass(/bg-mark-sky\/20/);
  await expect(row.locator("td").first()).toHaveClass(/border-l-status-approved-foreground/);
  await shot(page, "ws-02b-colours");
});

test("the owner sees the programmer's counts, not their marks", async () => {
  const { page } = owner;
  await page.goto(versionPath);
  const main = page.getByRole("region", { name: "Main programmers" });
  await expect(main.getByText("2 of 2 done")).toBeVisible({ timeout: 90_000 });
  await shot(page, "ws-03-owner");

  // The owner's own workspace is untouched
  await page.goto(`${versionPath}/workspace`);
  await expect(page.getByText("0 of 2 done")).toBeVisible({ timeout: 90_000 });
});
