import { type BrowserContext, expect, type Page, test } from "@playwright/test";

import { API, buildSpec, headers, signUp } from "./helpers";

/**
 * Specifications on the study page, in a real browser: one row per version, "New specification"
 * (a name and a first version number, then its setup), "New version", and a specification's own
 * link opening its latest version. Needs the dev servers and Mailpit.
 */

test.describe.configure({ mode: "serial" });

let owner: { context: BrowserContext; page: Page };
let projectId: string;
let studyId: string;
let specId: string;

test.beforeAll(async ({ browser }) => {
  owner = await signUp(browser, "E2E Owner");
  ({ projectId, studyId, specId } = await buildSpec(owner.context.request));
});

test.afterAll(async () => {
  await owner.context.request.delete(`${API}/projects/${projectId}`, { headers });
  await owner.context.close();
});

test("a specification's link opens its latest version", async () => {
  const { page } = owner;
  await page.goto(`/specs/${specId}`);
  await expect(page).toHaveURL(new RegExp(`/specs/${specId}/versions/1$`));
  await expect(page.getByRole("heading", { name: "SPEC-1001-PPK-v1" })).toBeVisible();
});

test("the study lists each version; a new version needs the latest approved", async () => {
  const { page } = owner;
  await page.goto(`/studies/${studyId}`);
  const table = page.getByRole("table", { name: "Specifications for study 1001" });
  await expect(table.getByRole("link", { name: "SPEC-1001-PPK-v1" })).toBeVisible();

  await page.getByRole("button", { name: "New version" }).click();
  const dialog = page.getByRole("dialog", { name: "New version" });
  // v1 is still a draft, so v2 can't start yet
  await expect(dialog.getByRole("radio", { name: /SPEC-1001-PPK-v2/ })).toBeDisabled();
  await expect(dialog.getByRole("button", { name: "Create version" })).toBeDisabled();
  await page.keyboard.press("Escape");
});

test("a new specification is named, numbered and set up next", async () => {
  const { page } = owner;
  await page.goto(`/studies/${studyId}`);
  await page.getByRole("button", { name: "New specification" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Name")).toHaveValue("spec-1001");
  await expect(dialog.getByLabel("Version")).toHaveValue("1");
  await dialog.getByLabel("Version").fill("3");
  await dialog.getByRole("button", { name: "Create specification" }).click();

  // Straight to its setup, and back there from the study page until its first version is saved
  await expect(page).toHaveURL(/\/versions\/new$/);
  await expect(page.getByText("spec-1001-v3", { exact: true })).toBeVisible();
  await page.goto(`/studies/${studyId}`);
  const row = page.getByRole("row", { name: /spec-1001-v3/ });
  await expect(row).toContainText("Setup not started");
  await row.getByRole("link", { name: "spec-1001-v3" }).click();
  await expect(page).toHaveURL(/\/versions\/new$/);

  // The same version name can't be used twice in the study
  await page.goto(`/studies/${studyId}`);
  await page.getByRole("button", { name: "New specification" }).click();
  await page.getByRole("dialog").getByLabel("Version").fill("3");
  await page.getByRole("dialog").getByRole("button", { name: "Create specification" }).click();
  await expect(page.getByRole("dialog")).toContainText("already has spec-1001-v3");
});
