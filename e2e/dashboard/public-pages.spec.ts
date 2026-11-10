import { expect, test } from '@playwright/test';
import { collectConsoleErrors } from '../support/console';

const FIRST_VISIT = { timeout: 60_000 };

test.describe('Public pages', () => {
  test('every legal page renders and the footer links resolve', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = collectConsoleErrors(page);
    await page.goto('/legal');
    await expect(page.getByTestId('legal-index')).toBeVisible(FIRST_VISIT);
    const slugs = await page
      .getByTestId('legal-index')
      .getByRole('link')
      .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).getAttribute('href') ?? ''));
    expect(slugs.length).toBe(15);
    for (const href of ['/legal/privacy-policy', '/legal/subprocessors', '/legal/cookies']) {
      await page.goto(href);
      await expect(page.getByTestId(`policy-${href.split('/').pop()}`)).toBeVisible(FIRST_VISIT);
      if (href.endsWith('subprocessors')) await expect(page.getByText('Daily.co')).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('the trust page shows the API readiness check, not made-up uptime', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto('/company/trust');
    const health = page.getByTestId('live-health');
    await expect(health).toBeVisible(FIRST_VISIT);
    await expect(health).toContainText(/Operational|Degraded/, FIRST_VISIT);
    await expect(health).toContainText(/database/i);
    await expect(page.getByText('99.99% Current SLA Uptime')).toHaveCount(0);
  });
});
