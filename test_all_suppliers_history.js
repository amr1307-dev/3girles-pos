import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function testAllSuppliersHistory() {
  console.log('Testing transaction history for ALL merchants in UI...');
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

    const merchants = ['صفوت', 'عاطف', 'سيد ضاحي', 'حسين باريس', 'محمد النوبي'];

    for (const name of merchants) {
      console.log(`Checking merchant history for: ${name}...`);
      const card = page.locator(`span:has-text("${name}")`).first();
      if (await card.isVisible()) {
        await card.click();
        await page.waitForTimeout(1000);

        // Check if transactions table exists and has rows
        const rowsCount = await page.locator('table tbody tr').count();
        console.log(`Merchant [${name}] transaction rows count: ${rowsCount}`);
        if (rowsCount > 0) {
          console.log(`✅ Merchant [${name}] history displayed successfully!`);
        } else {
          console.error(`❌ Merchant [${name}] history is empty!`);
        }
      }
    }

    await page.screenshot({ path: path.join(screenshotDir, 'all_merchants_history_verified.png') });
    console.log('🎉 Screenshot all_merchants_history_verified.png captured!');

  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
}

testAllSuppliersHistory();
