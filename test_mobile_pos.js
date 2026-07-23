import { chromium, devices } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function testMobilePOSView() {
  console.log('Testing Mobile Viewport & Full System capabilities on iPhone/Mobile device...');
  const browser = await chromium.launch({ headless: true });
  // Emulate mobile phone (iPhone 13 / Android screen size)
  const context = await browser.newContext({
    ...devices['iPhone 13'],
  });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:3300', { timeout: 15000 });
    await page.waitForTimeout(1500);

    // Login
    await page.locator('input[type="text"]').fill('admin');
    await page.locator('input[type="password"]').fill('admin');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2500);

    // Screenshot 1: Mobile Dashboard
    await page.screenshot({ path: path.join(screenshotDir, 'mobile_dashboard_verified.png') });
    console.log('🎉 Screenshot mobile_dashboard_verified.png captured!');

    // Open POS on Mobile
    const posCard = page.locator('text=نقطة البيع').first();
    if (await posCard.isVisible()) {
      await posCard.click();
      await page.waitForTimeout(2000);

      // Open Session if needed
      const openBtn = page.locator('button:has-text("فتح الجلسة")').first();
      if (await openBtn.isVisible()) {
        await openBtn.click();
        await page.waitForTimeout(1500);
      }

      // Add a product to cart on mobile
      const firstProduct = page.locator('button:has-text("إضافة")').first();
      if (await firstProduct.isVisible()) {
        await firstProduct.click();
        await page.waitForTimeout(1000);
      }

      // Screenshot 2: Mobile POS View with Bottom Floating Bar
      await page.screenshot({ path: path.join(screenshotDir, 'mobile_pos_verified.png') });
      console.log('🎉 Screenshot mobile_pos_verified.png captured!');
    }

  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
}

testMobilePOSView();
