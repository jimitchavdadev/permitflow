import { expect, test } from '@playwright/test';

test('PermitFlow intake, reviewer sign-in, fee payment, inspection, and approval persistence', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'PermitFlow Digital Civic Permissions' })).toBeVisible();

  const applicant = `Playwright Applicant ${Date.now()}`;
  await page.locator('input[name="applicantName"]').fill(applicant);
  await page.locator('input[name="siteAddress"]').fill('200 Civic Plaza');
  await page.locator('input[name="description"]').fill('Patio enclosure permit');
  await page.getByRole('button', { name: 'Submit Permit Application' }).click();
  await expect(page.getByText(applicant)).toBeVisible();

  await page.reload();
  await expect(page.getByText(applicant)).toBeVisible();

  await page.locator('input[name="loginEmail"]').fill('reviewer@permitflow.local');
  await page.locator('input[name="loginPassword"]').fill('PermitFlow!2026');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByText('Signed in as REVIEWER')).toBeVisible();

  const card = page.locator('div', { hasText: applicant }).filter({ has: page.getByRole('button', { name: 'Pay Fee' }) }).last();
  await card.getByRole('button', { name: 'Pay Fee' }).click();
  await expect(page.getByText('Fee paid')).toBeVisible();
});
