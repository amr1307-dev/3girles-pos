import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function testEditTransactionFeature() {
  console.log('Testing transaction edit functionality in UI...');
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

    // Click Sayed Dahi
    const dahiCard = page.locator('span:has-text("سيد ضاحي")').first();
    if (await dahiCard.isVisible()) {
      await dahiCard.click();
      await page.waitForTimeout(1500);

      // Click Edit button inside table row
      const editRowBtn = page.locator('table tbody tr button:has-text("تعديل")').first();
      if (await editRowBtn.isVisible()) {
        console.log('Clicking table row edit transaction button...');
        await editRowBtn.click();
        await page.waitForTimeout(1500);

        // Verify transaction edit modal title
        const modalHeader = await page.locator('h3:has-text("تعديل بيانات")').innerText();
        console.log(`Transaction Edit modal header: "${modalHeader}"`);

        await page.screenshot({ path: path.join(screenshotDir, 'transaction_editing_verified.png') });
        console.log('✅ Screenshot transaction_editing_verified.png captured!');
      }
    }
  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
}

testEditTransactionFeature();
