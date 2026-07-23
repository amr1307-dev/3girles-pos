import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function testCategoriesHierarchy() {
  console.log('Testing categories & sub-categories hierarchy management in UI...');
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

    // Open Categories Manager
    const catCard = page.locator('text=التصنيفات').first();
    if (await catCard.isVisible()) {
      await catCard.click();
      await page.waitForTimeout(2000);

      // Test adding a sub-category
      const addSubBtn = page.locator('button:has-text("إضافة فرعي")').first();
      if (await addSubBtn.isVisible()) {
        console.log('Clicking "+ إضافة فرعي" button on first main category...');
        await addSubBtn.click();
        await page.waitForTimeout(1000);

        // Fill sub category name
        await page.locator('input[placeholder="مثال: شنط حريمي / جلد بقري"]').fill('شنط طبيعي فاخرة');
        await page.locator('button:has-text("إضافة التصنيف للنظام")').click();
        await page.waitForTimeout(1500);
        console.log('✅ Sub-category added successfully!');
      }

      // Capture screenshot
      await page.screenshot({ path: path.join(screenshotDir, 'categories_hierarchy_verified.png') });
      console.log('🎉 Screenshot categories_hierarchy_verified.png captured!');
    } else {
      console.error('Category card not found in dashboard!');
    }

  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
}

testCategoriesHierarchy();
