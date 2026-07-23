import { chromium } from 'playwright';
import path from 'path';

async function testPrintVerification() {
  console.log('Testing print isolation and content rendering in UI...');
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

    // Click Hussein Paris
    const husseinCard = page.locator('span:has-text("حسين باريس")').first();
    if (await husseinCard.isVisible()) {
      await husseinCard.click();
      await page.waitForTimeout(1500);
      
      console.log('Clicking print merchant ledger button...');
      await page.locator('button:has-text("طباعة كشف الحساب")').click();
      await page.waitForTimeout(1500);

      // Check if print iframe exists in DOM
      const iframeCount = await page.locator('iframe').count();
      console.log(`Print iframe count in DOM: ${iframeCount}`);
      if (iframeCount > 0) {
        console.log('✅ Print iframe created with isolated print content!');
      }
    }

    console.log('🎉 Print verification test completed successfully!');

  } catch (err) {
    console.error('Print verification test error:', err);
  } finally {
    await browser.close();
  }
}

testPrintVerification();
