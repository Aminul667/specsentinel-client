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
  // The version page: statistics, then tabs; Programmers opens from its tab (and goes in the URL)
  await page.goto(versionPath);
  // The header: who approved it, its statistics and its actions
  await expect(page.getByRole("status").filter({ hasText: "Approved by E2E Programmer" })).toBeVisible({
    timeout: 90_000,
  });
  await expect(page.getByRole("group", { name: "Actions" }).getByRole("link", { name: "My workspace" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Specification" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Programmers" }).click();
  await expect(page).toHaveURL(/\?tab=programmers$/);
  await expect(page.getByRole("region", { name: "Main programmers" })).toContainText("Nobody yet.", {
    timeout: 90_000,
  });
  await page.getByRole("button", { name: "Assign programmers" }).click();
  const dialog = page.getByRole("dialog", { name: "Assign programmers" });
  // Each role is a dropdown: open it, tick people, close it
  await dialog.getByRole("button", { name: "Main programmers" }).click();
  await page.getByRole("option", { name: /E2E Programmer/ }).click();
  await shot(page, "ws-01-assign");
  await page.keyboard.press("Escape");
  await dialog.getByRole("button", { name: "QC programmers" }).click();
  await page.getByRole("option", { name: /E2E Owner/ }).click();
  await page.keyboard.press("Escape");
  await expect(dialog.getByRole("button", { name: "Main programmers" })).toContainText("E2E Programmer");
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
  const first = page.getByRole("row", { name: /ID/ });
  await expect(first).toBeVisible({ timeout: 90_000 });

  // Select both rows (click, then Shift-click), right-click them: the menu acts on both
  await first.click();
  await page.getByRole("row", { name: /TIME/ }).click({ modifiers: ["Shift"] });
  await page.getByRole("row", { name: /TIME/ }).click({ button: "right" });
  const menu = page.getByRole("menu");
  await expect(menu).toContainText("2 rows selected");
  await shot(page, "ws-02-menu");
  await menu.getByRole("menuitem", { name: "Status" }).click();
  await page.getByRole("menuitemradio", { name: "Done" }).click();
  await expect(first.locator("td").first()).toHaveClass(/border-l-status-approved-foreground/, { timeout: 90_000 });

  await first.click({ button: "right" });
  await page.getByRole("menu").getByRole("menuitem", { name: "Colour" }).click();
  await page.getByRole("menuitem", { name: "sky" }).click();
  await expect(first).toHaveAttribute("style", /--row-tint: var\(--mark-sky-picked\)/);
  // A picked colour looks the same in both themes: the row's background and text don't change
  const look = () =>
    first.evaluate((row) => [getComputedStyle(row).backgroundColor, getComputedStyle(row).color].join(" / "));
  const inLight = await look();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  expect(await look()).toBe(inLight);
  await page.emulateMedia({ colorScheme: "light" });

  await first.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Add note…" }).click();
  const dialog = page.getByRole("dialog", { name: "Note on 2 rows" });
  await dialog.getByLabel("Note").fill("Check the units");
  await dialog.getByRole("button", { name: "Save note" }).click();
  await expect(dialog).toBeHidden();

  // The indicator by the row's number opens its status and note
  const indicator = page.getByRole("button", { name: "Row 1: Done, with a note" });
  await indicator.click();
  await expect(page.getByRole("dialog")).toContainText("Check the units");
  // The status dot is drawn in the Done badge's text colour
  const dot = indicator.locator("span").first();
  const badge = page.getByRole("dialog").getByText("Done", { exact: true });
  expect(await dot.evaluate((node) => getComputedStyle(node).backgroundColor)).toBe(
    await badge.evaluate((node) => getComputedStyle(node).color),
  );
  await page.keyboard.press("Escape");

  // A new group with the first row: its own table below, the row staying in the full table
  await first.click({ button: "right" });
  await page.getByRole("menu").getByRole("menuitem", { name: "Clear selection" }).click();
  await first.click({ button: "right" });
  await page.getByRole("menu").getByRole("menuitem", { name: "Group" }).click();
  await page.getByRole("menuitem", { name: "New group…" }).click();
  const newGroup = page.getByRole("dialog", { name: "New group" });
  await newGroup.getByLabel("Name").fill("Dosing");
  await newGroup.getByRole("radio", { name: "plum" }).click();
  await newGroup.getByRole("button", { name: "Create group" }).click();
  const group = page.getByRole("region", { name: "Dosing" });
  await expect(group.getByRole("row", { name: /ID/ })).toBeVisible({ timeout: 90_000 });
  await expect(group.getByRole("row", { name: /TIME/ })).toHaveCount(0);
  // In the full table, the row has the group's marker; hovering it shows the name
  const marker = page.getByRole("img", { name: "Group: Dosing" });
  await marker.hover();
  await expect(page.getByRole("tooltip")).toHaveText("Dosing");

  // The group's menu sets the status of all its rows (here Blocked, then back to Done)
  const groupMenu = page.getByRole("button", { name: "Group Dosing: actions" });
  const groupStatus = async (status: string) => {
    await groupMenu.click();
    await page.getByRole("menuitem", { name: "Status of all its rows" }).click();
    const option = page.getByRole("menuitemradio", { name: status });
    await expect(option).toBeVisible();
    await shot(page, "ws-03a-group-menu");
    await option.click();
  };
  // Closed with Esc, it opens again
  await groupMenu.click();
  await expect(page.getByRole("menuitem", { name: "Rename or recolour…" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toBeHidden();
  await groupStatus("Blocked");
  await expect(group.locator("tbody td").first()).toHaveClass(/border-l-status-changes-foreground/);
  await groupStatus("Done");
  await expect(group.locator("tbody td").first()).toHaveClass(/border-l-status-approved-foreground/);
  await shot(page, "ws-03-workspace");

  // The page scrolls (no scroll box inside), and the header row stays under the top bar (64px)
  await page.setViewportSize({ width: 1280, height: 320 });
  await page.mouse.wheel(0, 120);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
  const header = page.getByRole("region", { name: "All variables" }).locator("thead");
  await expect.poll(async () => Math.round((await header.boundingBox())?.y ?? 0)).toBe(64);
  await shot(page, "ws-03b-sticky");
  await page.setViewportSize({ width: 1440, height: 900 });
});

test("the owner sees the programmer's counts, not their marks", async () => {
  const { page } = owner;
  await page.goto(`${versionPath}?tab=programmers`);
  const main = page.getByRole("region", { name: "Main programmers" });
  await expect(main.getByText("2 of 2 done")).toBeVisible({ timeout: 90_000 });
  // The statistics show the main programmers' progress to the owner
  await expect(page.getByRole("definition").filter({ hasText: "2 of 2 done" })).toBeVisible();
  await shot(page, "ws-04-owner");

  // The owner's own workspace is untouched
  await page.goto(`${versionPath}/workspace`);
  await expect(page.getByRole("row", { name: /ID/ })).toBeVisible({ timeout: 90_000 });
  await expect(page.getByRole("button", { name: /^Row \d+:/ })).toHaveCount(0);
});
