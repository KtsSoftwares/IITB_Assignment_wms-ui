import { test, expect } from '@playwright/test';

const techUser = process.env.EVAL_TECHNICIAN_USERNAME || 'demo_technician';
const techPass = process.env.EVAL_TECHNICIAN_PASSWORD || '';
const auditorUser = process.env.EVAL_AUDITOR_USERNAME || 'demo_auditor';
const auditorPass = process.env.EVAL_AUDITOR_PASSWORD || '';

test.describe('Warehouse Management System E2E', () => {
  test('Technician can load a pallet into a free slot and unload it back to A1', async ({ page }) => {
    test.skip(!techPass, 'EVAL_TECHNICIAN_PASSWORD not provided in environment');

    await page.goto('/');
    await page.fill('input[name="username"]', techUser);
    await page.fill('input[name="password"]', techPass);
    await page.click('button[type="submit"]');

    await expect(page.getByText('Warehouse Floor Map')).toBeVisible();

    // Pick a free storage location (e.g. A2, which is not seeded by default)
    const targetCell = page.getByTestId('cell-A2');
    await expect(targetCell).toContainText('FREE');

    // Open Load dialog and submit pallet details
    await page.getByRole('button', { name: /Load Pallet/i }).click();
    const uniquePallet = `PLT-E2E-${Date.now()}`;
    await page.fill('input[name="pallet_number"]', uniquePallet);
    await page.fill('input[name="barcode"]', '999888777666');
    await page.fill('input[name="item_name"]', 'Playwright Test Unit');
    await page.fill('input[name="quantity"]', '12');
    await page.selectOption('select[name="location_code"]', 'A2');
    await page.getByRole('button', { name: /Confirm Load/i }).click();

    // Verify A2 becomes occupied and displays the new pallet number
    await expect(targetCell).toContainText('OCCUPIED');
    await expect(targetCell).toContainText(uniquePallet);

    // Select A2 and verify inspector details, then unload
    await targetCell.click();
    await expect(page.getByText('Playwright Test Unit')).toBeVisible();
    await page.getByRole('button', { name: /Unload A2/i }).click();

    // Verify A2 returns to FREE
    await expect(targetCell).toContainText('FREE');
  });

  test('Auditor has read-only access and can view 7-day occupancy dashboard', async ({ page }) => {
    test.skip(!auditorPass, 'EVAL_AUDITOR_PASSWORD not provided in environment');

    await page.goto('/');
    await page.fill('input[name="username"]', auditorUser);
    await page.fill('input[name="password"]', auditorPass);
    await page.click('button[type="submit"]');

    // Auditor should not see Load Pallet or Users tabs
    await expect(page.getByRole('button', { name: /Load Pallet/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Users/i })).toHaveCount(0);

    // Navigate to Auditor Dashboard and verify chart and metrics
    await page.getByRole('button', { name: /Auditor Dashboard/i }).click();
    await expect(page.getByText('7-Day Occupancy & Free Capacity History')).toBeVisible();
    await expect(page.getByRole('img', { name: /7-day warehouse occupancy bar chart/i })).toBeVisible();
  });
});