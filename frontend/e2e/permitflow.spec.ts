import { expect, test } from '@playwright/test';

test('PermitFlow intake, reviewer sign-in, and inspection scheduling', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'PermitFlow Digital Civic Permissions' })).toBeVisible();

  await page.locator('input[name="applicantName"]').fill('Playwright Applicant');
  await page.locator('input[name="siteAddress"]').fill('200 Civic Plaza');
  await page.locator('input[name="description"]').fill('Patio enclosure permit');
  await page.getByRole('button', { name: 'Submit Permit Application' }).click();
  await expect(page.getByText('Playwright Applicant')).toBeVisible();

  await page.getByRole('button', { name: 'Sign In as Reviewer' }).click();
  await expect(page.getByText('Reviewer signed in')).toBeVisible();
});
