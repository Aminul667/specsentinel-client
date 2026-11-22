import { type APIRequestContext, type APIResponse, type BrowserContext, expect, type Locator, type Page, test } from "@playwright/test";

/**
 * The specification table step in a real browser: things a simulated DOM can't show,
 * like which element is actually under the mouse. Needs the dev servers running.
 * One throwaway account per run; each test builds (and deletes) its own project.
 */

const API = process.env.E2E_API_URL ?? "http://localhost:8000/v1";
const FRONTEND = process.env.E2E_BASE_URL ?? "http://localhost:3000";
// Mailpit, where the dev API sends its emails (docker compose)
const MAILPIT = process.env.E2E_MAILPIT_URL ?? "http://localhost:8026/api/v1";
// The API only accepts changes coming from the frontend's origin
const headers = { Origin: FRONTEND };

async function ok(response: APIResponse) {
  expect(response.ok(), `${response.url()} → ${response.status()} ${await response.text()}`).toBeTruthy();
  return response.json();
}

/** A project with a specification whose table has 2 columns and 2 rows (ID, TIME). */
async function buildSpec(request: APIRequestContext) {
  const project = await ok(await request.post(`${API}/projects`, { headers, data: { code: `E2E-${Date.now() % 1_000_000}` } }));
  const study = await ok(await request.post(`${API}/projects/${project.id}/studies`, { headers, data: { number: "1001" } }));
  const spec = await ok(await request.post(`${API}/studies/${study.id}/specs`, { headers, data: { datasetType: "PPK" } }));
  const version = `${API}/specs/${spec.id}/versions/1`;
  await ok(await request.post(`${API}/specs/${spec.id}/versions`, { headers, data: { datasetName: "e2e_ppk" } }));
  await ok(await request.put(`${version}/sources`, { headers, data: { sources: [{ name: "PC" }], revision: 0 } }));
  const withColumns = await ok(
    await request.put(`${version}/columns`, {
      headers,
      data: { columns: [{ name: "Variable" }, { name: "Label" }], columnsRevision: 0 },
    }),
  );
  const variable: string = withColumns.columns[0].id;
  await ok(await request.patch(`${version}/rows`, { headers, data: { newRows: [{ [variable]: "ID" }, { [variable]: "TIME" }] } }));
  return { projectId: project.id as string, specId: spec.id as string };
}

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

/** The email-verification token sent to `email`, read from Mailpit (waiting for it to arrive). */
async function verificationToken(request: APIRequestContext, email: string) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const search = await ok(await request.get(`${MAILPIT}/search`, { params: { query: `to:"${email}"` } }));
    const id: string | undefined = search.messages?.[0]?.ID;
    if (id) {
      const message = await ok(await request.get(`${MAILPIT}/message/${id}`));
      const token = /verify-email\?token=([A-Za-z0-9_.-]+)/.exec(`${message.Text} ${message.HTML}`)?.[1];
      if (token) return token;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`No verification email for ${email} in Mailpit`);
}

test.describe.configure({ mode: "serial" });

let context: BrowserContext;
let page: Page;
let projectId: string;

test.beforeAll(async ({ browser }) => {
  context = await browser.newContext();
  page = await context.newPage();
  const email = `e2e-${Date.now()}@example.com`;
  const password = "e2e-Password-123";
  await ok(await context.request.post(`${API}/auth/signup`, { headers, data: { name: "E2E Tester", email, password } }));
  // Verify the email as a person would (the dev API may require it), then sign in
  const token = await verificationToken(context.request, email);
  await ok(await context.request.post(`${API}/auth/verify-email`, { headers, data: { token } }));
  await ok(await context.request.post(`${API}/auth/login`, { headers, data: { email, password } }));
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
