import { type BrowserContext, expect, type Locator, type Page, test } from "@playwright/test";

import { API, buildSpec, headers, signUp } from "./helpers";

/**
 * The specification table step in a real browser: things a simulated DOM can't show,
 * like which element is actually under the mouse. Needs the dev servers running.
 * One throwaway account per run; each test builds (and deletes) its own project.
 */

/** True when the element under the middle of `locator` is the locator's element (or inside it). */
async function isOnTop(page: Page, locator: Locator) {
  const box = await locator.boundingBox();
  const element = await locator.elementHandle();
  if (!box || !element) return false;
  return page.evaluate(
    ({ x, y, target }) => {
      const top = document.elementFromPoint(x, y);
      return !!top && (top === target || target.contains(top));
    },
    { x: box.x + box.width / 2, y: box.y + box.height / 2, target: element },
  );
}

test.describe.configure({ mode: "serial" });

let context: BrowserContext;
let page: Page;
let projectId: string;

test.beforeAll(async ({ browser }) => {
  ({ context, page } = await signUp(browser, "E2E Tester"));
});

test.afterAll(async () => {
  await context.close();
});

test.beforeEach(async () => {
  const built = await buildSpec(context.request);
  projectId = built.projectId;
  await page.goto(`/specs/${built.specId}/versions/1/edit?step=table`);
  await expect(page.getByRole("grid", { name: "Specification table" })).toBeVisible({ timeout: 90_000 });
});

test.afterEach(async () => {
  await context.request.delete(`${API}/projects/${projectId}`, { headers });
});

test("a row's drag handle is under the mouse on hover, and a click opens the row menu", async () => {
  await page.getByRole("row").filter({ hasText: "TIME" }).locator("td").first().hover();
  const handle = page.getByRole("button", { name: /Row 2: drag to reorder/ });
  await expect(handle).toBeVisible();
  expect(await isOnTop(page, handle)).toBe(true);
  await handle.click();
  await expect(page.getByRole("menuitem", { name: "Insert row above" })).toBeVisible();
});

test("a column's hover actions are visible and clickable", async () => {
  await page.getByRole("columnheader", { name: /Label/ }).hover();
  const remove = page.getByRole("button", { name: "Delete column Label" });
  await expect(remove).toBeVisible();
  expect(await isOnTop(page, remove)).toBe(true);
});

test("typing in a cell saves it", async () => {
  await page.getByRole("gridcell", { name: "Label, row 1, empty" }).click();
  await page.keyboard.type("Subject identifier");
  await page.keyboard.press("Enter");
  await expect(page.getByText("All changes saved")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("gridcell", { name: "Label, row 1" })).toHaveText("Subject identifier");
});

test("pasting a block from a spreadsheet fills cells and adds rows", async () => {
  const cell = page.getByRole("gridcell", { name: "Label, row 2, empty" });
  await cell.focus();
  await cell.evaluate((element) => {
    const data = new DataTransfer();
    data.setData("text/plain", "Time\nDependent variable\nDose\n");
    element.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await expect(page.getByText("3 cells pasted · 2 rows added")).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "Label, row 4" })).toHaveText("Dose");
});
