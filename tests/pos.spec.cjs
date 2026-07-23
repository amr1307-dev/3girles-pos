const { test, expect } = require('@playwright/test');
const { spawn } = require('child_process');
const path = require('path');
const http = require('http');

let serverProcess;

function waitForServer(url, timeout = 25000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      http.get(url, (res) => { res.resume(); resolve(); })
        .on('error', () => {
          if (Date.now() - start > timeout) reject(new Error('Server start timeout'));
          else setTimeout(check, 300);
        });
    };
    check();
  });
}

async function login(page) {
  await page.goto('http://localhost:3001', { waitUntil: 'networkidle' });
  const inputs = page.locator('input');
  await inputs.nth(0).fill('admin');
  await inputs.nth(1).fill('admin');
  await page.locator('button[type="submit"]').click();
  // Wait for login to succeed - error message disappears, dashboard shows
  await page.waitForTimeout(1500);
  const error = page.locator('[class*="bg-rose"]');
  if (await error.isVisible().catch(() => false)) {
    throw new Error('Login failed: ' + (await error.textContent()));
  }
}

test.describe('3 Girles POS System', () => {

  test.beforeAll(async () => {
    const projectRoot = path.resolve(__dirname, '..');
    serverProcess = spawn('node', [path.join(projectRoot, 'server', 'index.js')], {
      stdio: 'pipe',
      cwd: projectRoot,
      env: { ...process.env, PORT: '3001' },
    });
    serverProcess.stdout.on('data', (d) => process.stdout.write('[server] ' + d));
    serverProcess.stderr.on('data', (d) => process.stderr.write('[server-err] ' + d));
    await waitForServer('http://localhost:3001/api/reports/dashboard');
  });

  test.afterAll(async () => {
    if (serverProcess) { serverProcess.kill(); serverProcess = null; }
  });

  test('Login as admin', async ({ page }) => {
    await login(page);
    const text = await page.locator('h1, h2').first().textContent();
    expect(text).toContain('3');
  });

  test('Login fails with wrong password', async ({ page }) => {
    await page.goto('http://localhost:3001', { waitUntil: 'networkidle' });
    const inputs = page.locator('input');
    await inputs.nth(0).fill('admin');
    await inputs.nth(1).fill('wrongpass');
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('text=خطأ').or(page.locator('[class*="bg-rose"]')).first()).toBeVisible({ timeout: 10000 });
  });

  test('Dashboard shows action cards', async ({ page }) => {
    await login(page);
    const cards = page.locator('button.card');
    await expect(cards.first()).toBeVisible({ timeout: 5000 });
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test('Open session enters POS', async ({ page }) => {
    await login(page);
    // Find and fill opening balance
    const numInput = page.locator('input[type="number"]').first();
    if (await numInput.isVisible({ timeout: 3000 })) {
      await numInput.fill('500');
      await page.locator('button').filter({ hasText: /جلس/ }).click();
    }
    // POS should show - either main area or session already open
    await page.waitForTimeout(2000);
  });

  test('Products card navigates to product manager', async ({ page }) => {
    await login(page);
    const cards = page.locator('button.card');
    await cards.nth(2).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 5000 });
  });

  test('Settings card navigates to settings page', async ({ page }) => {
    await login(page);
    const cards = page.locator('button.card');
    await cards.nth(4).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 5000 });
  });

  test('Reports card navigates to reports', async ({ page }) => {
    await login(page);
    const cards = page.locator('button.card');
    await cards.nth(1).click();
    await page.waitForTimeout(2000);
    await expect(page.locator('main').first()).toBeVisible({ timeout: 5000 });
  });

  test('Toggle dark mode', async ({ page }) => {
    await login(page);
    await page.locator('button').filter({ hasText: /☀|🌙/ }).first().click();
    await page.waitForTimeout(500);
    const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(isDark).toBe(true);
  });
});
