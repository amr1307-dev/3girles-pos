import { chromium } from 'playwright';
import path from 'path';

const screenshotDir = 'C:/Users/amr11/.gemini/antigravity/brain/b5388f56-80d9-422e-a482-6a2f02b5f631';

async function verifyUrls() {
  console.log('Starting URL verification test...');
  const browser = await chromium.launch({ headless: true });
  
  try {
    // 1. Verify http://localhost:3300
    const ctx1 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p1 = await ctx1.newPage();
    console.log('Verifying http://localhost:3300...');
    await p1.goto('http://localhost:3300', { timeout: 15000 });
    await p1.waitForTimeout(1500);
    await p1.locator('input[type="text"]').fill('admin');
    await p1.locator('input[type="password"]').fill('admin');
    await p1.locator('button[type="submit"]').click();
    await p1.waitForTimeout(2500);
    await p1.locator('text=الموردين والتجار').click();
    await p1.waitForTimeout(2500);
    await p1.screenshot({ path: path.join(screenshotDir, 'verify_3300_suppliers.png') });
    console.log('✅ http://localhost:3300 verification screenshot saved!');

    // 2. Verify http://localhost:3001
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p2 = await ctx2.newPage();
    console.log('Verifying http://localhost:3001...');
    await p2.goto('http://localhost:3001', { timeout: 15000 });
    await p2.waitForTimeout(1500);
    await p2.locator('input[type="text"]').fill('admin');
    await p2.locator('input[type="password"]').fill('admin');
    await p2.locator('button[type="submit"]').click();
    await p2.waitForTimeout(2500);
    await p2.locator('text=الموردين والتجار').click();
    await p2.waitForTimeout(2500);
    await p2.screenshot({ path: path.join(screenshotDir, 'verify_3001_suppliers.png') });
    console.log('✅ http://localhost:3001 verification screenshot saved!');

  } catch (err) {
    console.error('Verification error:', err);
  } finally {
    await browser.close();
  }
}

verifyUrls();
