import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function testAutoUpdateModal() {
  console.log('Testing Auto-Update Notification Badge & Release Modal...');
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

    // Open POS to see header update badge
    const posCard = page.locator('text=نقطة البيع').first();
    if (await posCard.isVisible()) {
      await posCard.click();
      await page.waitForTimeout(1500);

      // Open session if needed
      const openBtn = page.locator('button:has-text("فتح الجلسة")').first();
      if (await openBtn.isVisible()) {
        await openBtn.click();
        await page.waitForTimeout(1500);
      }

      // Click update badge in top header
      const updateBadge = page.locator('button:has-text("تحديث جديد متاح")').first();
      if (await updateBadge.isVisible()) {
        console.log('Found Auto-Update badge in POS header, clicking...');
        await updateBadge.click();
        await page.waitForTimeout(1500);

        await page.screenshot({ path: path.join(screenshotDir, 'auto_update_modal_verified.png') });
        console.log('🎉 Screenshot auto_update_modal_verified.png captured!');
      }
    }

  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
}

testAutoUpdateModal();
