import { expect, test } from '@playwright/test';
import { loginTenant } from '../support/auth';
import { collectConsoleErrors } from '../support/console';

const FIRST_VISIT = { timeout: 60_000 };

test.describe('Device & behaviour collector', () => {
  test('a site key lets the collector script report a device and typing rhythm that the tenant can score', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = collectConsoleErrors(page);
    await loginTenant(page);
    await page.goto('/dashboard/integrations/collector');

    // The dashboard's own origin stands in for the merchant's site.
    const origin = new URL(page.url()).origin;
    const form = page.getByTestId('collector-key-form');
    await expect(form).toBeVisible(FIRST_VISIT);
    const name = `E2E checkout ${Date.now()}`;
    await form.getByLabel('Name').fill(name);
    await form.getByLabel('Allowed origins').fill(origin);
    await form.getByRole('button', { name: 'Create site key' }).click();

    const row = page.getByTestId('collector-keys').getByRole('row').filter({ hasText: name });
    await expect(row).toBeVisible(FIRST_VISIT);
    const siteKey = ((await row.textContent()) ?? '').match(/dspk_[A-Za-z0-9_-]+/)?.[0];
    expect(siteKey).toBeTruthy();
    const snippet = (await page.getByTestId('collector-snippet').textContent()) ?? '';
    const apiBase = snippet.match(/apiBase: "([^"]+)"/)?.[1];
    expect(apiBase).toMatch(/\/api\/v1$/);

    // Load the published script exactly as a merchant page would, start a session with consent, then type.
    await page.addScriptTag({ url: '/sdk/v1/collector.js' });
    const session = await page.evaluate(
      async ({ key, base }) => {
        const ds = (window as unknown as { DeepSense: { init: (o: object) => Promise<{ sessionId: string; deviceId: string }> } })
          .DeepSense;
        return ds.init({ siteKey: key, apiBase: base, externalSessionId: 'e2e-checkout', consent: true });
      },
      { key: siteKey, base: apiBase },
    );
    expect(session.sessionId).toBeTruthy();
    expect(session.deviceId).toBeTruthy();

    await page.evaluate(() => {
      const input = document.createElement('input');
      input.name = 'card_holder';
      input.setAttribute('data-testid', 'collector-probe');
      document.body.prepend(input);
    });
    await page.getByTestId('collector-probe').pressSequentially('Ada Lovelace', { delay: 90 });
    await page.mouse.move(100, 100);
    await page.mouse.move(400, 300, { steps: 25 });
    await page.evaluate(() => (window as unknown as { DeepSense: { flush: () => Promise<void> } }).DeepSense.flush());

    await page.getByRole('button', { name: 'Refresh sessions' }).click();
    const sessionRow = page.getByTestId('collector-sessions').getByRole('row').filter({ hasText: 'e2e-checkout' }).first();
    await expect(sessionRow).toBeVisible(FIRST_VISIT);
    await expect(sessionRow).not.toContainText('No consent');
    await sessionRow.getByRole('button', { name: 'Score now' }).click();
    await expect(sessionRow).toContainText(/Risk \d+ · bot \d+%/, FIRST_VISIT);

    // The device landed in the registry.
    await sessionRow.getByRole('link').click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/devices/${session.deviceId}`), FIRST_VISIT);

    expect(errors).toEqual([]);
  });
});
