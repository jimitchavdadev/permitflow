import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '/home/zoro/Roger/Projects/All-Stack/Urban/civicos/frontend/node_modules/playwright/index.mjs';

const BASE_URL = process.env.E2E_WEB_URL || 'http://127.0.0.1:13107';
const OUT_DIR = path.resolve(process.cwd(), '../test-results');
fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/home/zoro/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
  args: ['--no-sandbox', '--disable-gpu'],
});

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const consoleErrors = [];
const pageErrors = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text());
});
page.on('pageerror', (e) => pageErrors.push(e.message));

try {
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'PermitFlow Digital Civic Permissions' }).waitFor();

  // 1. Submit new permit application
  const applicant = `E2E Builder ${Date.now().toString().slice(-4)}`;
  await page.locator('input[name="applicantName"]').fill(applicant);
  await page.locator('input[name="siteAddress"]').fill('200 Civic Plaza');
  await page.locator('input[name="description"]').fill('Solar canopy E2E test');
  await page.getByRole('button', { name: 'Submit Permit Application' }).click();
  await page.locator('[role="status"]', { hasText: 'Submitted PRM-' }).waitFor();

  const statusBadge = await page.locator('[role="status"]').textContent();
  const permitNumber = (statusBadge || '').replace('Submitted ', '').trim();

  // 2. Upload checklist document to MinIO via UI
  const tmpPdf = path.join(OUT_DIR, 'e2e-site-plan.pdf');
  fs.writeFileSync(tmpPdf, '%PDF-1.4\n%E2E Site Plan');
  await page.getByLabel(`Upload checklist document for ${permitNumber}`).setInputFiles(tmpPdf);
  await page.locator('[role="status"]', { hasText: 'Uploaded e2e-site-plan.pdf' }).waitFor();

  // 3. Pay fee
  const row = page.locator('div', { hasText: permitNumber }).filter({ has: page.getByRole('button', { name: 'Pay Fee' }) }).last();
  await row.getByRole('button', { name: 'Pay Fee' }).click();
  await page.locator('[role="status"]', { hasText: 'Fee paid' }).waitFor();

  // 4. Reviewer sign-in
  await page.getByLabel('Staff email').fill('reviewer@permitflow.local');
  await page.getByLabel('Staff password').fill('PermitFlow!2026');
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.locator('[role="status"]', { hasText: 'Signed in as REVIEWER' }).waitFor();

  // 5. Schedule inspection & approve permit
  const staffRow = page.locator('div', { hasText: permitNumber }).filter({ has: page.getByRole('button', { name: 'Approve Permit' }) }).last();
  await staffRow.getByRole('button', { name: 'Schedule Inspection' }).click();
  await page.locator('[role="status"]', { hasText: 'Inspection scheduled' }).waitFor();

  await staffRow.getByRole('button', { name: 'Approve Permit' }).click();
  await page.locator('[role="status"]', { hasText: 'Permit approved' }).waitFor();

  // 6. Reload and verify persistence
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator(`text=${permitNumber}`).waitFor();

  // 7. Responsive checks
  for (const vp of [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 375, height: 812 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(150);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `Horizontal overflow detected at ${vp.name} (${vp.width}px)`);
    await page.screenshot({ path: path.join(OUT_DIR, `permitflow-${vp.name}.png`), fullPage: true });
  }

  assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
  assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
  console.log('PERMITFLOW E2E PASSED (desktop, tablet, mobile, MinIO upload, RBAC, approval, persistence, zero console errors)');
} finally {
  await browser.close();
}
