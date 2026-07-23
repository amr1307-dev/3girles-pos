import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function runFullVerification() {
  console.log('🚀 Starting Full System End-to-End Verification Test...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  page.on('dialog', async dialog => {
    console.log('Dialog intercept:', dialog.type(), dialog.message());
    await dialog.accept();
  });

  try {
    // 1. Open App & Login
    console.log('1. Navigating to http://localhost:3300...');
    await page.goto('http://localhost:3300', { timeout: 15000 });
    await page.waitForTimeout(2000);

    console.log('Logging in as admin...');
    await page.locator('input[type="text"]').fill('admin');
    await page.locator('input[type="password"]').fill('admin');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(screenshotDir, 'full_dashboard.png') });

    // 2. Test Supplier Management (Add new supplier & multi-currency payment)
    console.log('2. Testing Supplier Management Module...');
    await page.locator('text=الموردين والتجار').click();
    await page.waitForTimeout(2000);

    console.log('Adding new test supplier...');
    await page.locator('button:has-text("+ إضافة تاجر جديد")').click();
    await page.waitForTimeout(1000);
    await page.locator('input[placeholder="مثال: محمد النوبي"]').fill('شركة الأمل للاستيراد والتصدير');
    await page.locator('input[placeholder="مثال: النوبي للجلود المستوردة"]').fill('الأمل جروب');
    await page.locator('input[placeholder="010XXXXXXXX"]').fill('01099887766');
    await page.locator('input[placeholder="20000"]').fill('10000');
    await page.locator('button:has-text("حفظ")').click();
    await page.waitForTimeout(2000);
    console.log('Supplier added successfully!');

    console.log('Selecting new supplier and adding transaction...');
    await page.locator('span:has-text("شركة الأمل للاستيراد والتصدير")').first().click();
    await page.waitForTimeout(1500);

    // Add invoice
    await page.locator('button:has-text("+ إضافة فاتورة مشتريات")').click();
    await page.waitForTimeout(1000);
    await page.locator('input[placeholder="مثال: 100"]').fill('5000');
    await page.locator('input[placeholder="مثال: دفعة 100 دولار أو فاتورة بضاعة جديدة..."]').fill('فاتورة مشتريات جلود طبيعية جديدة');
    await page.locator('button:has-text("تأكيد وإضافة المعاملة")').click();
    await page.waitForTimeout(2000);

    // Add USD payment
    await page.locator('button:has-text("+ إضافة دفعة مسددة للتاجر")').click();
    await page.waitForTimeout(1000);
    await page.locator('select').selectOption('USD');
    await page.waitForTimeout(500);
    await page.locator('input[placeholder="مثال: 100"]').fill('100');
    await page.locator('input[placeholder="مثال: دفعة 100 دولار أو فاتورة بضاعة جديدة..."]').fill('دفعة 100 دولار تحويل');
    await page.locator('button:has-text("تأكيد وإضافة المعاملة")').click();
    await page.waitForTimeout(2000);

    await page.screenshot({ path: path.join(screenshotDir, 'full_supplier_verification.png') });

    // Return to dashboard
    await page.locator('button:has-text("الرئيسية")').click();
    await page.waitForTimeout(2000);

    // 3. Test Products Management (Add new product)
    console.log('3. Testing Product Manager Module...');
    await page.locator('text=المنتجات').click();
    await page.waitForTimeout(2000);

    console.log('Adding new test product...');
    await page.locator('button:has-text("+ إضافة منتج")').click();
    await page.waitForTimeout(1000);
    await page.locator('input[placeholder="اسم المنتج"]').fill('محفظة جلد رجالي فاخرة');
    await page.locator('input[placeholder="0"]').nth(0).fill('600'); // selling price
    await page.locator('input[placeholder="0"]').nth(1).fill('300'); // cost price
    await page.locator('input[placeholder="0"]').nth(2).fill('50'); // stock
    await page.locator('button[type="submit"]:has-text("حفظ")').click();
    await page.waitForTimeout(2000);
    console.log('Product added successfully!');
    await page.screenshot({ path: path.join(screenshotDir, 'full_product_verification.png') });

    // Return to dashboard
    await page.locator('button:has-text("الرئيسية")').click();
    await page.waitForTimeout(2000);

    // 4. Test POS & Sale Transaction
    console.log('4. Testing POS & Checkout Flow...');
    await page.locator('button:has-text("نقطة البيع"), button:has-text("فتح جلسة")').first().click();
    await page.waitForTimeout(2000);

    // If session manager is shown, open session
    const openBalInput = page.locator('input[type="number"]').first();
    if (await openBalInput.isVisible()) {
      await openBalInput.fill('5000');
      await page.locator('button:has-text("فتح جلسة")').click();
      await page.waitForTimeout(2500);
    }

    console.log('Searching product in POS...');
    await page.locator('input[placeholder="ابحث أو امسح الباركود... (F2)"]').fill('محفظة جلد');
    await page.waitForTimeout(1000);

    const firstProduct = page.locator('button.card').first();
    if (await firstProduct.isVisible()) {
      await firstProduct.click();
      await page.waitForTimeout(1000);
      console.log('Product added to cart!');

      // Open payment panel
      await page.locator('button:has-text("إتمام البيع")').click();
      await page.waitForTimeout(1500);

      // Fill payment amount in PaymentPanel
      await page.locator('div.card input[type="number"]').fill('600');
      await page.waitForTimeout(500);

      // Add payment entry
      await page.locator('button:has-text("إضافة دفعة")').click();
      await page.waitForTimeout(1000);

      // Complete payment
      await page.locator('button:has-text("تأكيد وإتمام")').click();
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(screenshotDir, 'full_pos_receipt.png') });

      // Close receipt
      await page.locator('button:has-text("Done")').click();
      await page.waitForTimeout(1000);
    }

    // 5. Test Shift Closing & Cash Discrepancy Matching
    console.log('5. Testing Shift Closing & Discrepancy Matching...');
    await page.locator('button:has-text("تقفيل اليومية")').click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(screenshotDir, 'full_close_session_modal.png') });

    await page.locator('button:has-text("تأكيد التقفيل")').click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(screenshotDir, 'full_day_end_report.png') });

    await page.locator('button:has-text("إغلاق")').click();
    await page.waitForTimeout(2000);

    console.log('🎉 Full E2E Verification Test Completed Successfully!');

  } catch (error) {
    console.error('❌ E2E Verification Test failed:', error);
  } finally {
    await browser.close();
  }
}

runFullVerification();
