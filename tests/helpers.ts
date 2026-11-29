import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const API_BASE_URL = (
  process.env.API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '');

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. Export all six EVAL_* variables before running Playwright.`
    );
  }
  return value;
}

export function getEvalCredentials() {
  return {
    admin: {
      username: requireEnv('EVAL_ADMIN_USERNAME'),
      password: requireEnv('EVAL_ADMIN_PASSWORD'),
    },
    auditor: {
      username: requireEnv('EVAL_AUDITOR_USERNAME'),
      password: requireEnv('EVAL_AUDITOR_PASSWORD'),
    },
    technician: {
      username: requireEnv('EVAL_TECHNICIAN_USERNAME'),
      password: requireEnv('EVAL_TECHNICIAN_PASSWORD'),
    },
  };
}

export async function loginViaUI(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/warehouse$/);
  await expect(page.getByTestId('cell-A1')).toBeVisible();
}

export async function getAccessToken(
  request: APIRequestContext,
  username: string,
  password: string
): Promise<string> {
  const res = await request.post(`${API_BASE_URL}/api/auth/login/`, {
    data: { username, password },
  });
  expect(res.status()).toBe(200);
  const body = (await res.json()) as { access: string };
  return body.access;
}

export async function findFreeCellCodes(page: Page, count = 1): Promise<string[]> {
  const freeCells = page.locator('[data-testid^="cell-"][data-state="FREE"]');
  await expect(freeCells.first()).toBeVisible();
  const total = await freeCells.count();
  expect(total).toBeGreaterThanOrEqual(count);

  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const testId = await freeCells.nth(i).getAttribute('data-testid');
    if (testId) codes.push(testId.replace('cell-', ''));
  }
  return codes;
}

export async function parseOccupiedCount(page: Page): Promise<number> {
  const text = (await page.getByTestId('map-occupied-count').textContent()) ?? '';
  const match = text.match(/Occupied:\s*(\d+)/);
  if (!match) throw new Error(`Could not parse occupied count from: "${text}"`);
  return Number(match[1]);
}