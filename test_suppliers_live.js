import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function testSuppliersLive() {
  console.log('Testing Suppliers page on http://localhost:3300...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:3300', { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Login as admin
    await page.locator('input[type="text"]').fill('admin');
    await page.locator('input[type="password"]').fill('admin');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(3000);

    // Click Suppliers Action Card
    console.log('Opening Suppliers page...');
    await page.locator('text=الموردين والتجار').click();
    await page.waitForTimeout(3000);

    // Capture screenshot
    await page.screenshot({ path: path.join(screenshotDir, 'suppliers_live_populated.png') });
    console.log('✅ Screenshot suppliers_live_populated.png saved!');

    // Check count of suppliers listed
    const count = await page.locator('div.card span.font-bold').count();
    console.log(`Found ${count} elements in suppliers list.`);

  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
}

testSuppliersLive();
