import { type BrowserContext, expect, type Page, test } from "@playwright/test";

import { API, e2eEmail, emailLink, headers, ok, signUp } from "../../e2e/helpers";
import { GUIDE_STEPS } from "../../src/features/guide/steps";

/**
 * Makes the user guide's screenshots (`pnpm guide:screenshots`): a demo owner (Ann) builds
 * project BX-100 → study 1001 → spec-1001 through the app, a demo reviewer (Ben) approves it,
 * and each step is captured as public/images/guide/<shot>.jpg, light mode, 1440×900. The demo
 * project is deleted at the end. Data the pictures don't show is set up through the API.
 */

test.describe.configure({ mode: "serial" });

const OUT = "public/images/guide";
const SHOTS = new Set(GUIDE_STEPS.flatMap((step) => step.shots.map((shot) => shot.shot)));
const taken = new Set<string>();

let ann: { context: BrowserContext; page: Page };
let ben: { context: BrowserContext; page: Page };
let projectId = "";
let specId = "";
const benEmail = e2eEmail("ben");

/** Save the screen as one of the guide's images (development tools hidden). */
async function shot(page: Page, name: string) {
  expect(SHOTS.has(name), `${name} isn't a shot in src/features/guide/steps.ts`).toBe(true);
  await page.addStyleTag({
    content: "nextjs-portal, .tsqd-parent-container, .tsqd-open-btn-container { display: none !important; }",
  });
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 85 });
  taken.add(name);
}

const version = (number: number) => `${API}/specs/${specId}/versions/${number}`;

test.beforeAll(async ({ browser }) => {
  ann = await signUp(browser, "Ann Lee");
});

test.afterAll(async () => {
  if (projectId) await ann.context.request.delete(`${API}/projects/${projectId}`, { headers });
  await ann?.context.close();
  await ben?.context.close();
});

test("getting started", async ({ browser }) => {
  const guest = await browser.newContext();
  const page = await guest.newPage();
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Ann Lee");
  await page.getByLabel("Work email").fill("ann.lee@example.com");
  await page.getByLabel("Password", { exact: true }).fill("a-long-passphrase");
  await page.getByLabel("Confirm password").fill("a-long-passphrase");
  await shot(page, "sign-up");
  await guest.close();

  await ann.page.goto("/settings/profile");
  await expect(ann.page.getByLabel("Full name")).toHaveValue("Ann Lee");
  await shot(ann.page, "profile");
});

test("a project and a study", async () => {
  const { page } = ann;
  await page.goto("/projects");
  await page.getByRole("button", { name: "New project" }).first().click();
  const project = page.getByRole("dialog");
  await project.getByLabel("Project code").fill("BX-100");
  await project.getByLabel("Title (optional)").fill("Bexaprolin development program");
  await project.getByLabel("Compound (optional)").fill("BX-100 (bexaprolin)");
  await project.getByLabel("Indication (optional)").fill("Plaque psoriasis");
  await shot(page, "new-project");
  await project.getByRole("button", { name: "Create project" }).click();
  await page.waitForURL(/\/projects\/[0-9a-f-]+$/);
  projectId = page.url().split("/").at(-1)!;
  await expect(page.getByRole("heading", { level: 2, name: /BX-100/ })).toBeVisible();
  await shot(page, "project");

  await page.getByRole("button", { name: "Add study" }).first().click();
  const study = page.getByRole("dialog");
  await study.getByLabel("Study number").fill("1001");
  await study.getByLabel("Title (optional)").fill("Single ascending dose study in healthy volunteers");
  await shot(page, "new-study");
  await study.getByRole("button", { name: "Add study" }).click();
  await page.waitForURL(/\/studies\/[0-9a-f-]+$/);
  await expect(page.getByText("No specifications yet")).toBeVisible();
  await shot(page, "study");
});

test("a specification, set up in three steps", async () => {
  const { page } = ann;
  await page.getByRole("button", { name: "New specification" }).first().click();
  await expect(page.getByRole("dialog").getByLabel("Name")).toHaveValue("spec-1001");
  await shot(page, "new-specification");
  await page.getByRole("dialog").getByRole("button", { name: "Create specification" }).click();
  await page.waitForURL(/\/specs\/[0-9a-f-]+\/versions\/new$/);
  specId = page.url().split("/specs/")[1]!.split("/")[0]!;

  // Step 1: the output dataset
  await page.getByLabel("Dataset name").fill("bx100_1001_ppk");
  await page.getByLabel("Label (optional)").fill("PopPK analysis dataset");
  await page.getByLabel("Format").fill("CSV");
  await page.keyboard.press("Escape");
  await shot(page, "setup-output");
  await page.getByRole("button", { name: "Save and continue" }).click();

  // Step 2: the source datasets
  await page.waitForURL(/step=sources/);
  const sources: [string, string, string][] = [
    ["DM", "SDTM", "Demographics"],
    ["EX", "SDTM", "Exposure"],
    ["PC", "SDTM", "Pharmacokinetic concentrations"],
  ];
  for (const [index, [name, model, description]] of sources.entries()) {
    if (index > 0) await page.getByRole("button", { name: "Add source dataset" }).click();
    await page.getByLabel("Name").nth(index).fill(name);
    await page.keyboard.press("Escape");
    await page.getByLabel("Model").nth(index).fill(model);
    await page.keyboard.press("Escape");
    await page.getByLabel("Description (optional)").nth(index).fill(description);
  }
  await shot(page, "setup-sources");
  await page.getByRole("button", { name: "Save and continue" }).click();
  await page.waitForURL(/step=table/);

  // Step 3: the table (filled through the API, as typing it would take long)
  const read = await ok(await ann.context.request.get(version(1)));
  const columns = await ok(
    await ann.context.request.put(`${version(1)}/columns`, {
      headers,
      data: {
        columnsRevision: read.columnsRevision,
        columns: ["Variable", "Label", "Unit", "Source", "Derivation"].map((name) => ({ name })),
      },
    }),
  );
  const id = Object.fromEntries(
    columns.columns.map((column: { id: string; name: string }) => [column.name, column.id]),
  );
  const rows: [string, string, string, string, string][] = [
    ["ID", "Subject identifier", "", "DM", "Numeric code of DM.USUBJID"],
    ["TIME", "Time since first dose", "h", "EX, PC", "Hours from the first EX.EXSTDTC"],
    ["EVID", "Event identifier", "", "EX, PC", "1 for doses (EX), 0 for observations (PC)"],
    ["AMT", "Dose amount", "mg", "EX", "EX.EXDOSE on dose records"],
    ["DV", "Concentration", "ng/mL", "PC", "PC.PCSTRESN on observation records"],
    ["MDV", "Missing DV", "", "PC", "1 when DV is missing or below the LLOQ"],
    ["AGE", "Age", "years", "DM", "DM.AGE"],
    ["SEX", "Sex", "", "DM", "1 for male, 2 for female"],
  ];
  await ok(
    await ann.context.request.patch(`${version(1)}/rows`, {
      headers,
      data: {
        newRows: rows.map(([variable, label, unit, source, derivation]) => ({
          [id.Variable]: variable,
          [id.Label]: label,
          [id.Unit]: unit,
          [id.Source]: source,
          [id.Derivation]: derivation,
        })),
      },
    }),
  );
  await page.reload();
  await expect(page.getByRole("grid", { name: "Specification table" })).toContainText("Time since first dose");
  await shot(page, "setup-table");

  // A list column whose values are the source datasets
  await page.getByRole("button", { name: "Actions for column Source" }).click();
  await page.getByRole("menuitem", { name: /^List/ }).click();
  const dialog = page.getByRole("dialog", { name: "Make Source a list column" });
  await dialog.getByRole("combobox", { name: "Values from" }).click();
  await page.getByRole("option", { name: /Source datasets/ }).click();
  await shot(page, "list-column");
  await dialog.getByRole("button", { name: "Make it a list column" }).click();
  await expect(dialog).toBeHidden();
});

test("sharing and comments", async () => {
  const { page } = ann;
  await page.goto(`/specs/${specId}/versions/1`);
  await page.getByRole("button", { name: "Actions", exact: true }).click();
  await page.getByRole("menuitem", { name: "Share specification" }).click();
  const share = page.getByRole("dialog");
  await share.getByLabel("Email address").fill("ben.okafor@example.com");
  await shot(page, "share");
  await page.keyboard.press("Escape");

  await page.getByRole("cell", { name: "TIME" }).first().hover();
  await page.getByRole("button", { name: /Comment on Row 2 \(TIME\) · Variable/ }).click();
  const panel = page.getByRole("dialog", { name: "Comments" });
  await panel.getByRole("combobox", { name: "Comment" }).fill("Should TIME restart at each period?");
  await panel.getByRole("button", { name: "Comment", exact: true }).click();
  // Posted: the thread shows with its buttons and the box is empty again (no spinner in the shot)
  await expect(panel.getByRole("button", { name: "Reply" })).toBeVisible();
  await expect(panel.getByRole("combobox", { name: "New thread" })).toHaveValue("");
  await expect(panel).toContainText("Should TIME restart at each period?");
  await shot(page, "comments");
  await panel.getByRole("button", { name: "Close" }).click();
});

test("review and approval", async ({ browser }) => {
  // Ben joins as a reviewer of the specification (through his invitation)
  await ok(
    await ann.context.request.post(`${API}/specs/${specId}/invitations`, {
      headers,
      data: { email: benEmail, role: "reviewer" },
    }),
  );
  ben = await signUp(browser, "Ben Okafor", benEmail);
  const token = await emailLink(ben.context.request, benEmail, /invitations\/([A-Za-z0-9_.-]+)/);
  await ok(await ben.context.request.post(`${API}/invitations/token/${token}/accept`, { headers }));
  // The comment is settled before the review
  const threads = await ok(await ann.context.request.get(`${version(1)}/threads`));
  for (const thread of threads) {
    await ok(await ann.context.request.post(`${version(1)}/threads/${thread.id}/resolve`, { headers }));
  }

  const { page } = ann;
  await page.goto(`/specs/${specId}/versions/1`);
  await page.getByRole("button", { name: "Submit for review" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("checkbox", { name: /Ben Okafor/ }).check();
  await dialog.getByLabel("Change note (optional)").fill("First version for review");
  await shot(page, "submit-review");
  await dialog.getByRole("button", { name: "Submit for review" }).click();
  await expect(dialog).toBeHidden();

  await ok(await ben.context.request.post(`${version(1)}/decision`, { headers, data: { decision: "approve" } }));
  await page.goto(`/specs/${specId}/versions/1?tab=reviews`);
  await expect(page.getByRole("tabpanel")).toContainText("Approved");
  await shot(page, "review-history");
});

test("versions and comparing", async () => {
  const { page } = ann;
  await page.goto(`/studies/${(await ok(await ann.context.request.get(`${API}/specs/${specId}`))).study.id}`);
  await page.getByRole("button", { name: "New version" }).click();
  const dialog = page.getByRole("dialog", { name: "New version" });
  await dialog.getByRole("button", { name: "Create version" }).click();
  await expect(page.getByRole("link", { name: "spec-1001-v2" })).toBeVisible();

  // A change in v2 to compare
  const v2 = await ok(await ann.context.request.get(version(2)));
  const unit = v2.columns.find((column: { name: string }) => column.name === "Unit").id;
  const dv = v2.rows.find((row: { values: Record<string, string> }) => Object.values(row.values).includes("DV"));
  await ok(
    await ann.context.request.patch(`${version(2)}/rows/${dv.id}`, { headers, data: { values: { [unit]: "µg/L" } } }),
  );
  await page.reload();
  await expect(page.getByRole("link", { name: "spec-1001-v2" })).toBeVisible();
  await shot(page, "versions");

  await page.goto(`/specs/${specId}/versions/2/compare?base=1`);
  await expect(page.getByText("µg/L").first()).toBeVisible();
  await shot(page, "compare");
});

test("export", async () => {
  const { page } = ann;
  await page.goto(`/specs/${specId}/versions/1`);
  await page.getByRole("button", { name: "Export" }).click();
  await expect(page.getByRole("menuitem", { name: /PDF/ })).toBeVisible();
  await shot(page, "export");
  await page.keyboard.press("Escape");
});

test("programming", async () => {
  const { page } = ann;
  await page.goto(`/specs/${specId}/versions/1?tab=programmers`);
  await page.getByRole("button", { name: "Assign programmers" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Assign programmers" });
  await dialog.getByRole("button", { name: "Main programmers" }).click();
  await page.getByRole("option", { name: /Ben Okafor/ }).click();
  await page.keyboard.press("Escape");
  await dialog.getByRole("button", { name: "QC programmers" }).click();
  await page.getByRole("option", { name: /Ann Lee/ }).click();
  await page.keyboard.press("Escape");
  await shot(page, "assign-programmers");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();

  // Ben's workspace, marked through the API: statuses, a colour, a note and a group
  const workspace = `${version(1)}/workspace`;
  await ok(await ben.context.request.get(workspace));
  const rows: { id: string; values: Record<string, string> }[] = (await ok(await ben.context.request.get(version(1))))
    .rows;
  const ids = rows.map((row) => row.id);
  const marks = (data: object) => ben.context.request.patch(`${workspace}/marks`, { headers, data });
  await ok(await marks({ rowIds: ids.slice(0, 3), status: "done" }));
  await ok(await marks({ rowIds: ids.slice(3, 5), status: "in_progress", color: "sky" }));
  await ok(await marks({ rowIds: [ids[5]], status: "blocked", note: "Waiting for the LLOQ from the lab" }));
  await ok(
    await ben.context.request.post(`${workspace}/groups`, {
      headers,
      data: { name: "Dosing", color: "plum", rowIds: [ids[2], ids[3]] },
    }),
  );
  await ben.page.goto(`/specs/${specId}/versions/1/workspace`);
  await expect(ben.page.getByRole("region", { name: "Dosing" })).toBeVisible();
  await shot(ben.page, "workspace");
});

test("notifications", async () => {
  const { page } = ben;
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Notifications/ }).click();
  await expect(page.getByRole("dialog", { name: "Notifications" })).toBeVisible();
  await shot(page, "notifications");
  await page.keyboard.press("Escape");

  await page.goto("/settings/mention-emails");
  await expect(page.getByRole("heading", { name: /Mention emails/ })).toBeVisible();
  await shot(page, "mention-emails");
});

test("every guide image was made", () => {
  expect([...SHOTS].filter((name) => !taken.has(name))).toEqual([]);
});
