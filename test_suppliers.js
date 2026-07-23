import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function runSupplierTest() {
  console.log('Starting Playwright Supplier System Test...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  page.on('dialog', async dialog => {
    console.log('Dialog intercept:', dialog.type(), dialog.message());
    await dialog.accept();
  });

  try {
    console.log('Navigating to http://localhost:3300...');
    await page.goto('http://localhost:3300', { timeout: 15000 });
    await page.waitForTimeout(2000);
    
    // Log in
    console.log('Logging in as admin...');
    await page.locator('input[type="text"]').fill('admin');
    await page.locator('input[type="password"]').fill('admin');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(3000);

    // Click Suppliers Action Card on Dashboard
    console.log('Opening Supplier Management module...');
    await page.locator('text=الموردين والتجار').click();
    await page.waitForTimeout(3000);

    // Capture main suppliers screen
    await page.screenshot({ path: path.join(screenshotDir, 'suppliers_dashboard.png') });
    console.log('Suppliers dashboard screenshot captured.');

    // Select "محمد النوبي" from list
    console.log('Selecting "محمد النوبي"...');
    const nobyCard = page.locator('text=محمد النوبي');
    if (await nobyCard.isVisible()) {
      await nobyCard.click();
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(screenshotDir, 'supplier_noby_ledger.png') });
      console.log('Noby ledger screenshot captured.');
    }

    console.log('Supplier test completed successfully!');

  } catch (error) {
    console.error('Supplier test failed:', error);
  } finally {
    await browser.close();
  }
}

runSupplierTest();
