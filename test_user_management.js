import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function testUserManagement() {
  console.log('Testing User Management & Permissions screen...');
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

    // Open User Manager
    const userCard = page.locator('text=المستخدمين').first();
    if (await userCard.isVisible()) {
      await userCard.click();
      await page.waitForTimeout(2000);

      // Open Add User Modal
      await page.locator('button:has-text("إضافة مستخدم جديد")').click();
      await page.waitForTimeout(1000);

      await page.screenshot({ path: path.join(screenshotDir, 'user_manager_modal_verified.png') });
      console.log('🎉 Screenshot user_manager_modal_verified.png captured!');
    } else {
      console.error('Users card not found on dashboard!');
    }
  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
}

testUserManagement();
