import { type APIRequestContext, type APIResponse, type Browser, expect, type Page } from "@playwright/test";

/**
 * Shared by the real-browser tests: calling the API, signing up throwaway accounts
 * (verified through Mailpit) and building a specification to work on.
 */

export const API = process.env.E2E_API_URL ?? "http://localhost:8000/v1";
const FRONTEND = process.env.E2E_BASE_URL ?? "http://localhost:3000";
// Mailpit, where the dev API sends its emails (docker compose)
const MAILPIT = process.env.E2E_MAILPIT_URL ?? "http://localhost:8026/api/v1";
// The API only accepts changes coming from the frontend's origin
export const headers = { Origin: FRONTEND };

export async function ok(response: APIResponse) {
  expect(response.ok(), `${response.url()} → ${response.status()} ${await response.text()}`).toBeTruthy();
  return response.json();
}

/** The latest email to `email` whose text matches `pattern`, from Mailpit (waiting for it). */
export async function emailLink(request: APIRequestContext, email: string, pattern: RegExp): Promise<string> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const search = await ok(await request.get(`${MAILPIT}/search`, { params: { query: `to:"${email}"` } }));
    for (const summary of search.messages ?? []) {
      const message = await ok(await request.get(`${MAILPIT}/message/${summary.ID}`));
      const match = pattern.exec(`${message.Text} ${message.HTML}`);
      if (match) return match[1] ?? match[0];
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`No email to ${email} matching ${pattern} in Mailpit`);
}

/** A unique throwaway address for this run. */
export function e2eEmail(who: string) {
  return `e2e-${who.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}@example.com`;
}

/**
 * A browser session signed in as a new, verified account (verified through the emailed link,
 * as a person would).
 */
export async function signUp(browser: Browser, name: string, email = e2eEmail(name)) {
  const context = await browser.newContext();
  const password = "e2e-Password-123";
  await ok(await context.request.post(`${API}/auth/signup`, { headers, data: { name, email, password } }));
  const token = await emailLink(context.request, email, /verify-email\?token=([A-Za-z0-9_.-]+)/);
  await ok(await context.request.post(`${API}/auth/verify-email`, { headers, data: { token } }));
  await ok(await context.request.post(`${API}/auth/login`, { headers, data: { email, password } }));
  const page: Page = await context.newPage();
  return { context, page, email };
}

/** A project with a specification whose table has 2 columns and 2 rows (ID, TIME). */
export async function buildSpec(request: APIRequestContext) {
  const project = await ok(
    await request.post(`${API}/projects`, { headers, data: { code: `E2E-${Date.now() % 1_000_000}` } }),
  );
  const study = await ok(
    await request.post(`${API}/projects/${project.id}/studies`, { headers, data: { number: "1001" } }),
  );
  const spec = await ok(
    await request.post(`${API}/studies/${study.id}/specs`, { headers, data: { name: "SPEC-1001-PPK" } }),
  );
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
  await ok(
    await request.patch(`${version}/rows`, {
      headers,
      data: { newRows: [{ [variable]: "ID" }, { [variable]: "TIME" }] },
    }),
  );
  return { projectId: project.id as string, studyId: study.id as string, specId: spec.id as string };
}
