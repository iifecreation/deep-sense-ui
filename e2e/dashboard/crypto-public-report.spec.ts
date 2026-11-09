import { expect, test } from '@playwright/test';
import { collectConsoleErrors } from '../support/console';

const FIRST_VISIT = { timeout: 60_000 };

// The browser-test stack runs with PUBLIC_REPORT_CAPTCHA=disabled and no Turnstile site key, so the form
// submits without a challenge; production refuses that setting.
test.describe('Public crypto scam report', () => {
  test('a member of the public reports a scammer wallet and gets a reference', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectConsoleErrors(page);
    await page.goto('/report-crypto-scam');
    const form = page.getByTestId('public-report-form');
    await expect(form).toBeVisible(FIRST_VISIT);

    // Options (networks, scam types) come from the API.
    await expect(form.getByLabel('Network 1').locator('option')).not.toHaveCount(0);
    await form.getByLabel('Wallet address 1').fill(`0x${Date.now().toString(16).padStart(12, '0')}${'4'.repeat(28)}`);
    await form.getByLabel('Scam type').selectOption('pig_butchering');
    await form.getByLabel('Amount lost').fill('3200');
    await form.getByLabel('What happened').fill('A contact from a dating app moved me to a fake trading site.');
    await form.getByLabel('Consent').check();
    await form.getByRole('button', { name: 'Send report' }).click();

    const receipt = page.getByTestId('report-received');
    await expect(receipt).toBeVisible(FIRST_VISIT);
    await expect(receipt).toContainText(/CR-[0-9A-F]{8}/);
    expect(errors).toEqual([]);
  });
});
