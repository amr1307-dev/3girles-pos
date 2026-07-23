import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function runTest() {
  console.log('Starting Playwright POS App Automation Test...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  // Register dialog handler early to automatically handle all alerts and confirms
  page.on('dialog', async dialog => {
    console.log('Dialog intercept:', dialog.type(), dialog.message());
    await dialog.accept();
  });

  try {
    // 1. Navigate to POS
    console.log('Navigating to http://localhost:3300...');
    await page.goto('http://localhost:3300', { timeout: 15000 });
    await page.waitForTimeout(2000);
    
    // Check if on login screen
    const loginTitle = await page.locator('h1').innerText().catch(() => '');
    console.log('Current Page Title:', loginTitle);
    
    // 2. Log in as admin
    console.log('Logging in as admin...');
    await page.locator('input[type="text"]').fill('admin');
    await page.locator('input[type="password"]').fill('admin');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(3000);

    // Capture dashboard
    const dashboardTitle = await page.locator('h1').innerText().catch(() => '');
    console.log('Dashboard Page Title:', dashboardTitle);
    await page.screenshot({ path: path.join(screenshotDir, 'dashboard.png') });
    console.log('Dashboard screenshot captured.');

    // 3. Enter POS Screen
    console.log('Clicking POS Action Card to enter POS screen...');
    const posCard = page.locator('button:has-text("نقطة البيع"), button:has-text("فتح جلسة")').first();
    await posCard.click();
    await page.waitForTimeout(2000);

    // 4. Handle SessionManager opening balance if visible
    const openingBalanceInput = page.locator('input[type="number"]').first();
    if (await openingBalanceInput.isVisible()) {
      console.log('Session is closed. Opening a new session...');
      await openingBalanceInput.fill('5000');
      await page.locator('button:has-text("فتح جلسة")').click();
      await page.waitForTimeout(3000);
      console.log('Session opened successfully!');
    }

    // 5. POS Screen
    console.log('POS screen loaded. Waiting for cards to load...');
    await page.locator('button.card').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    await page.screenshot({ path: path.join(screenshotDir, 'pos_screen.png') });
    
    // Navigate to a category
    console.log('Navigating to category "شنط مستورد"...');
    const bagCategory = page.locator('text=شنط مستورد');
    if (await bagCategory.isVisible()) {
      await bagCategory.click();
      await page.waitForTimeout(1500);
    }

    // Keep clicking subcategories until we reach products listing
    let isLeaf = await page.locator('text=كل الماركات').isVisible();
    let limit = 5;
    while (!isLeaf && limit > 0) {
      console.log('Currently in subcategory navigation. Waiting for subcategories to load...');
      await page.locator('button.card').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
      const firstCard = page.locator('button.card').first();
      if (await firstCard.isVisible()) {
        await firstCard.click();
        await page.waitForTimeout(1500);
        isLeaf = await page.locator('text=كل الماركات').isVisible();
      } else {
        break;
      }
      limit--;
    }

    console.log('Products level reached. Waiting for products to render...');
    await page.locator('button.card').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    await page.screenshot({ path: path.join(screenshotDir, 'category_bags.png') });

    // Check products
    const productButtons = page.locator('button.card');
    const count = await productButtons.count();
    console.log(`Found ${count} products in active view.`);
    
    if (count > 0) {
      // Add first product to cart
      console.log('Adding product to cart...');
      await productButtons.first().click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(screenshotDir, 'cart_added.png') });

      // Open payment panel
      console.log('Opening payment panel...');
      await page.locator('button:has-text("إتمام البيع")').click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(screenshotDir, 'payment_modal.png') });

      // Click complete payment EGP
      console.log('Completing payment (Cash EGP)...');
      await page.locator('button:has-text("تأكيد وإتمام")').click();
      await page.waitForTimeout(2000);

      // Verify receipt screenshot
      console.log('Verifying receipt...');
      await page.screenshot({ path: path.join(screenshotDir, 'receipt.png') });
      console.log('Receipt screenshot captured.');

      // Close receipt
      console.log('Closing receipt...');
      await page.locator('button:has-text("Done")').click();
      await page.waitForTimeout(1000);
    }

    // 6. Test Session Closing Discrepancy (Click from header while in POS view)
    console.log('Opening Close Session modal from header...');
    await page.locator('button:has-text("تقفيل اليومية")').click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(screenshotDir, 'close_session_modal.png') });

    // Confirm close
    console.log('Confirming close to view discrepancy report...');
    await page.locator('button:has-text("تأكيد التقفيل")').click();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: path.join(screenshotDir, 'day_end_report.png') });
    console.log('Discrepancy Day End Report captured.');

    // Close report (returns to dashboard automatically)
    await page.locator('button:has-text("إغلاق")').click();
    await page.waitForTimeout(2000);

    // 7. Test Settings screen
    console.log('Opening Settings from Dashboard...');
    await page.locator('text=الإعدادات').click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(screenshotDir, 'settings_page.png') });
    console.log('Settings screenshot captured.');

    console.log('All tests completed successfully!');

  } catch (error) {
    console.error('Test failed with error:', error);
  } finally {
    await browser.close();
  }
}

runTest();
