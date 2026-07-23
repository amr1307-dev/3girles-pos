import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function testRealtimeBalanceUpdate() {
  console.log('Testing real-time automatic balance recalculation upon adding payment/invoice...');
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
    const merchantCard = page.locator('span:has-text("حسين باريس")').first();
    if (await merchantCard.isVisible()) {
      await merchantCard.click();
      await page.waitForTimeout(1500);

      // Get initial balance text
      const initialBalText = await page.locator('text=المبلغ المتبقي له حالياً').locator('..').locator('.font-mono').innerText();
      console.log(`Initial remaining balance for Hussein Paris: ${initialBalText}`);

      // Add a test payment of 5000 EGP
      await page.locator('button:has-text("إضافة دفعة مسددة للتاجر")').click();
      await page.waitForTimeout(1000);

      await page.locator('input[type="number"]').first().fill('5000');
      await page.locator('input[type="text"]').first().fill('دفعة تجريبية فورية');
      await page.locator('button:has-text("تأكيد وإضافة المعاملة")').click();
      await page.waitForTimeout(1500);

      // Get updated balance text
      const updatedBalText = await page.locator('text=المبلغ المتبقي له حالياً').locator('..').locator('.font-mono').innerText();
      console.log(`Updated remaining balance for Hussein Paris: ${updatedBalText}`);

      await page.screenshot({ path: path.join(screenshotDir, 'realtime_balance_update_verified.png') });
      console.log('🎉 Screenshot realtime_balance_update_verified.png captured!');
    } else {
      console.error('Hussein Paris card not found!');
    }

  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
}

testRealtimeBalanceUpdate();
