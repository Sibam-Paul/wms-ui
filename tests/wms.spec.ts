import { expect, test } from '@playwright/test';
import {
  API_BASE_URL,
  findFreeCellCodes,
  getAccessToken,
  getEvalCredentials,
  loginViaUI,
  parseOccupiedCount,
} from './helpers';

test.describe('GridFlow WMS End-to-End Suite', () => {
  test('1. RBAC enforces UI visibility and backend API restrictions across roles', async ({
    browser,
    request,
  }) => {
    const creds = getEvalCredentials();

    // Auditor: read-only, sees Auditor Dashboard, blocked from stock ops & user admin
    const auditorCtx = await browser.newContext();
    const auditorPage = await auditorCtx.newPage();
    await loginViaUI(auditorPage, creds.auditor.username, creds.auditor.password);

    await expect(auditorPage.getByRole('link', { name: 'Auditor Dashboard' })).toBeVisible();
    await expect(auditorPage.getByRole('link', { name: 'User Management' })).toHaveCount(0);
    await expect(auditorPage.getByTestId('open-load-dialog-btn')).toHaveCount(0);

    // Direct URL jump to /users must redirect away
    await auditorPage.goto('/users');
    await expect(auditorPage).toHaveURL(/\/warehouse$/);

    // Inspecting an occupied bay must NOT show Unload for Auditor
    const occupiedCell = auditorPage.locator('[data-testid^="cell-"][data-state="OCCUPIED"]').first();
    if ((await occupiedCell.count()) > 0) {
      await occupiedCell.click();
      await expect(auditorPage.getByRole('dialog')).toBeVisible();
      await expect(auditorPage.getByTestId('unload-pallet-btn')).toHaveCount(0);
    }
    await auditorCtx.close();

    // Backend must reject Auditor stock load with 403
    const auditorToken = await getAccessToken(
      request,
      creds.auditor.username,
      creds.auditor.password
    );
    const auditorLoadRes = await request.post(`${API_BASE_URL}/api/warehouse/load/`, {
      headers: { Authorization: `Bearer ${auditorToken}` },
      data: {
        pallet_number: 'E2E-FORBIDDEN',
        barcode: '000000',
        item_name: 'Blocked Item',
        quantity: 1,
        destination: 'E5',
      },
    });
    expect(auditorLoadRes.status()).toBe(403);

    // Technician: sees Load Pallet, blocked from Auditor Dashboard & User Management
    const techCtx = await browser.newContext();
    const techPage = await techCtx.newPage();
    await loginViaUI(techPage, creds.technician.username, creds.technician.password);

    await expect(techPage.getByTestId('open-load-dialog-btn')).toBeVisible();
    await expect(techPage.getByRole('link', { name: 'Auditor Dashboard' })).toHaveCount(0);
    await expect(techPage.getByRole('link', { name: 'User Management' })).toHaveCount(0);

    await techPage.goto('/auditor');
    await expect(techPage).toHaveURL(/\/warehouse$/);
    await techCtx.close();

    const techToken = await getAccessToken(
      request,
      creds.technician.username,
      creds.technician.password
    );
    const techAuditorRes = await request.get(`${API_BASE_URL}/api/dashboard/auditor/`, {
      headers: { Authorization: `Bearer ${techToken}` },
    });
    expect(techAuditorRes.status()).toBe(403);
  });

  test('2. Technician can load, inspect details, and unload a pallet cleanly', async ({
    page,
  }) => {
    const creds = getEvalCredentials();
    await loginViaUI(page, creds.technician.username, creds.technician.password);

    const [targetBay] = await findFreeCellCodes(page, 1);
    const initialOccupied = await parseOccupiedCount(page);
    const palletNum = `E2E-LOAD-${Date.now()}`;

    await page.getByTestId('open-load-dialog-btn').click();
    await page.locator('#pallet-number').fill(palletNum);
    await page.locator('#barcode').fill('8909990001112');
    await page.locator('#item-name').fill('E2E Test Servo Pack');
    await page.locator('#quantity').fill('14');
    await page.locator('#destination').selectOption(targetBay);
    await page.getByTestId('submit-load-btn').click();

    await expect(page.getByTestId('warehouse-feedback')).toContainText(palletNum);
    await expect(page.getByTestId(`cell-${targetBay}`)).toHaveAttribute('data-state', 'OCCUPIED');
    await expect(page.getByTestId('map-occupied-count')).toContainText(
      `Occupied: ${initialOccupied + 1} / 24`
    );

    // Inspect loaded pallet details
    await page.getByTestId(`cell-${targetBay}`).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText(palletNum);
    await expect(dialog).toContainText('8909990001112');
    await expect(dialog).toContainText('E2E Test Servo Pack');
    await expect(dialog).toContainText('14 units');

    // Unload pallet back via A1 (self-cleaning)
    await page.getByTestId('unload-pallet-btn').click();
    await expect(page.getByTestId(`cell-${targetBay}`)).toHaveAttribute('data-state', 'FREE');
    await expect(page.getByTestId('map-occupied-count')).toContainText(
      `Occupied: ${initialOccupied} / 24`
    );
  });

  test('3. Warehouse safeguards reject A1 storage, duplicate active pallets, and empty unloads', async ({
    page,
    request,
  }) => {
    const creds = getEvalCredentials();
    const techToken = await getAccessToken(
      request,
      creds.technician.username,
      creds.technician.password
    );

    // Cannot load into transfer point A1
    const a1Res = await request.post(`${API_BASE_URL}/api/warehouse/load/`, {
      headers: { Authorization: `Bearer ${techToken}` },
      data: {
        pallet_number: `E2E-A1-${Date.now()}`,
        barcode: '111222',
        item_name: 'Invalid Bay Test',
        quantity: 2,
        destination: 'A1',
      },
    });
    expect(a1Res.status()).toBe(400);

    await loginViaUI(page, creds.technician.username, creds.technician.password);
    const [bayOne, bayTwo] = await findFreeCellCodes(page, 2);
    const dupPalletNum = `E2E-DUP-${Date.now()}`;

    // Cannot unload an empty bay (409 Conflict)
    const emptyUnloadRes = await request.post(`${API_BASE_URL}/api/warehouse/unload/`, {
      headers: { Authorization: `Bearer ${techToken}` },
      data: { location: bayOne },
    });
    expect(emptyUnloadRes.status()).toBe(409);

    // Load a pallet into bayOne, then attempt duplicate active pallet number into bayTwo via UI
    try {
      await page.getByTestId('open-load-dialog-btn').click();
      await page.locator('#pallet-number').fill(dupPalletNum);
      await page.locator('#barcode').fill('8905550001');
      await page.locator('#item-name').fill('Duplicate Guard Item');
      await page.locator('#quantity').fill('5');
      await page.locator('#destination').selectOption(bayOne);
      await page.getByTestId('submit-load-btn').click();
      await expect(page.getByTestId(`cell-${bayOne}`)).toHaveAttribute('data-state', 'OCCUPIED');

      await page.getByTestId('open-load-dialog-btn').click();
      await page.locator('#pallet-number').fill(dupPalletNum);
      await page.locator('#barcode').fill('8905550002');
      await page.locator('#item-name').fill('Duplicate Guard Item 2');
      await page.locator('#quantity').fill('3');
      await page.locator('#destination').selectOption(bayTwo);
      await page.getByTestId('submit-load-btn').click();

      await expect(page.getByTestId('load-form-error')).toBeVisible();
      await expect(page.getByTestId('load-form-error')).toContainText(/already in warehouse stock/i);
      await expect(page.getByTestId(`cell-${bayTwo}`)).toHaveAttribute('data-state', 'FREE');
    } finally {
      // Ensure bayOne is always unloaded even if an assertion fails
      await request.post(`${API_BASE_URL}/api/warehouse/unload/`, {
        headers: { Authorization: `Bearer ${techToken}` },
        data: { location: bayOne },
      });
    }
  });

  test('4. Cross-session warehouse map updates automatically within 5 seconds', async ({
    browser,
    request,
  }) => {
    const creds = getEvalCredentials();
    const techCtx = await browser.newContext();
    const auditorCtx = await browser.newContext();
    const techPage = await techCtx.newPage();
    const auditorPage = await auditorCtx.newPage();

    await loginViaUI(techPage, creds.technician.username, creds.technician.password);
    await loginViaUI(auditorPage, creds.auditor.username, creds.auditor.password);

    const [targetBay] = await findFreeCellCodes(techPage, 1);
    await expect(auditorPage.getByTestId(`cell-${targetBay}`)).toHaveAttribute('data-state', 'FREE');

    const syncPalletNum = `E2E-SYNC-${Date.now()}`;

    try {
      // Technician loads a pallet in session 1
      await techPage.getByTestId('open-load-dialog-btn').click();
      await techPage.locator('#pallet-number').fill(syncPalletNum);
      await techPage.locator('#barcode').fill('8907770001');
      await techPage.locator('#item-name').fill('Cross Session Sync Pallet');
      await techPage.locator('#quantity').fill('8');
      await techPage.locator('#destination').selectOption(targetBay);
      await techPage.getByTestId('submit-load-btn').click();

      await expect(techPage.getByTestId(`cell-${targetBay}`)).toHaveAttribute(
        'data-state',
        'OCCUPIED'
      );

      // Auditor session must reflect OCCUPIED within 5 seconds without manual reload
      await expect(auditorPage.getByTestId(`cell-${targetBay}`)).toHaveAttribute(
        'data-state',
        'OCCUPIED',
        { timeout: 5_000 }
      );

      // Technician unloads; Auditor session must reflect FREE within 5 seconds
      await techPage.getByTestId(`cell-${targetBay}`).click();
      await techPage.getByTestId('unload-pallet-btn').click();
      await expect(techPage.getByTestId(`cell-${targetBay}`)).toHaveAttribute('data-state', 'FREE');

      await expect(auditorPage.getByTestId(`cell-${targetBay}`)).toHaveAttribute(
        'data-state',
        'FREE',
        { timeout: 5_000 }
      );
    } finally {
      const techToken = await getAccessToken(
        request,
        creds.technician.username,
        creds.technician.password
      );
      await request.post(`${API_BASE_URL}/api/warehouse/unload/`, {
        headers: { Authorization: `Bearer ${techToken}` },
        data: { location: targetBay },
      });
      await techCtx.close();
      await auditorCtx.close();
    }
  });

  test('5. Shuttle status and Auditor dashboard display consistent DB-backed metrics', async ({
    page,
  }) => {
    const creds = getEvalCredentials();
    await loginViaUI(page, creds.auditor.username, creds.auditor.password);

    const occupiedCount = await parseOccupiedCount(page);
    const freeCount = 24 - occupiedCount;

    // Shuttle Status page
    await page.getByRole('link', { name: 'Shuttle Status' }).click();
    await expect(page).toHaveURL(/\/shuttle$/);
    await expect(page.getByTestId('shuttle-identifier')).toContainText('SH-01');
    await expect(page.getByTestId('shuttle-status')).toBeVisible();
    await expect(page.getByTestId('shuttle-battery')).toContainText('%');

    // Auditor Dashboard page
    await page.getByRole('link', { name: 'Auditor Dashboard' }).click();
    await expect(page).toHaveURL(/\/auditor$/);
    await expect(page.getByTestId('kpi-occupied')).toContainText(`${occupiedCount} / 24`);
    await expect(page.getByTestId('kpi-free')).toContainText(`${freeCount} / 24`);
    await expect(page.getByTestId('auditor-chart').locator('svg').first()).toBeVisible();
    await expect(page.getByTestId('auditor-pallets-table')).toBeVisible();
    await expect(page.getByTestId('auditor-movements-table')).toBeVisible();
  });

  test('6. Admin can create a user, reset password, and revoke access immediately', async ({
    browser,
    page,
  }) => {
    const creds = getEvalCredentials();
    await loginViaUI(page, creds.admin.username, creds.admin.password);

    await page.getByRole('link', { name: 'User Management' }).click();
    await expect(page).toHaveURL(/\/users$/);

    const tempUsername = `e2e_tech_${Date.now()}`;
    const initialPassword = 'InitialTempPass123!';
    const resetPassword = 'UpdatedTempPass456!';

    // 1. Create new user
    await page.getByTestId('open-create-user-btn').click();
    await page.locator('#new-username').fill(tempUsername);
    await page.locator('#new-password').fill(initialPassword);
    await page.locator('#new-role').selectOption('TECHNICIAN');
    await page.getByTestId('submit-create-user-btn').click();

    const userRow = page.getByTestId(`user-row-${tempUsername}`);
    await expect(userRow).toBeVisible();
    await expect(userRow).toContainText('Active');

    // 2. Verify new user can sign in
    const workerCtx1 = await browser.newContext();
    const workerPage1 = await workerCtx1.newPage();
    await loginViaUI(workerPage1, tempUsername, initialPassword);
    await expect(workerPage1.getByTestId('open-load-dialog-btn')).toBeVisible();
    await workerCtx1.close();

    // 3. Reset password as Admin
    await page.getByTestId(`reset-password-btn-${tempUsername}`).click();
    await page.locator('#reset-password-input').fill(resetPassword);
    await page.getByTestId('submit-reset-password-btn').click();
    await expect(page.getByTestId('users-feedback')).toContainText(tempUsername);

    // 4. Verify new password works
    const workerCtx2 = await browser.newContext();
    const workerPage2 = await workerCtx2.newPage();
    await loginViaUI(workerPage2, tempUsername, resetPassword);
    await workerCtx2.close();

    // 5. Revoke access as Admin
    await page.getByTestId(`revoke-user-btn-${tempUsername}`).click();
    await expect(userRow).toContainText('Revoked');

    // 6. Verify login is now blocked
    const workerCtx3 = await browser.newContext();
    const workerPage3 = await workerCtx3.newPage();
    await workerPage3.goto('/login');
    await workerPage3.locator('#username').fill(tempUsername);
    await workerPage3.locator('#password').fill(resetPassword);
    await workerPage3.getByRole('button', { name: 'Sign In' }).click();
    await expect(workerPage3.getByRole('alert')).toBeVisible();
    await expect(workerPage3).toHaveURL(/\/login$/);
    await workerCtx3.close();
  });
});