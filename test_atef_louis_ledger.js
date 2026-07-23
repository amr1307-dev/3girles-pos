import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function testAtefLouis() {
  console.log('Testing Atef Louis supplier ledger in UI...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:3300', { timeout: 15000 });
    await page.waitForTimeout(1500);

    // Login
    await page.locator('input[type="text"]').fill('admin');
    await page.locator('input[type="password"]').fill('admin');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);

    // Open Suppliers
    await page.locator('text=الموردين والتجار').click();
    await page.waitForTimeout(2000);

    // Click Atef Louis
    const atefCard = page.locator('span:has-text("عاطف")').first();
    if (await atefCard.isVisible()) {
      await atefCard.click();
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(screenshotDir, 'atef_louis_ledger.png') });
      console.log('✅ Screenshot atef_louis_ledger.png captured!');
    }
  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
}

testAtefLouis();
