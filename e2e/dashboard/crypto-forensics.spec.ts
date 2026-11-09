import { expect, test } from '@playwright/test';
import { loginTenant } from '../support/auth';
import { collectConsoleErrors } from '../support/console';

// Routes compile on first visit under `next dev`.
const FIRST_VISIT = { timeout: 60_000 };
// The sandbox chain-data provider (CRYPTO_CHAIN_DATA_PROVIDER=sandbox) scripts this wallet as a money mule
// that forwards everything it receives to a labelled sandbox exchange.
const MULE = '0x5a4d000000000000000000000000000000000001';

// Random leading hex: tables show the first 10 characters, so they must differ between runs and browsers.
const uniqueAddress = (fill = '7') =>
  `0x${Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0')}${Date.now().toString(16).slice(-4)}${fill.repeat(28)}`;

test.describe('Crypto forensics', () => {
  test('screening a wallet explains the risk and traces funds to the cash-out', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = collectConsoleErrors(page);
    await loginTenant(page);
    await page.goto('/dashboard/crypto');
    const form = page.getByTestId('crypto-screen-form');
    await expect(form).toBeVisible(FIRST_VISIT);

    await form.getByLabel('Wallet address').fill(MULE);
    await form.getByRole('button', { name: 'Screen' }).click();

    await expect(page).toHaveURL(new RegExp(`/dashboard/crypto/address/ethereum/${MULE}`), FIRST_VISIT);
    const verdict = page.getByTestId('crypto-verdict');
    await expect(verdict).toBeVisible(FIRST_VISIT);
    await expect(verdict).toContainText(/Recommended: (hold|review|block)/);
    await expect(verdict).toContainText(/Money mule/i);
    await expect(page.getByTestId('signal-pass_through')).toContainText('Funds passed straight through');
    await expect(page.getByTestId('score-breakdown')).toContainText(/\+\d+/);

    await page.getByRole('tab', { name: 'Fund flow' }).click();
    await page.getByTestId('crypto-trace').click();
    await expect(page.getByTestId('trace-graph')).toBeVisible();
    await expect(page.getByTestId('trace-endpoint').first()).toContainText(/Exchange/);

    await page.getByRole('tab', { name: 'Transfers' }).click();
    await expect(page.getByRole('cell', { name: /USDT/ }).first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('a victim report is filed and confirmed, and an investigation tracks the wallet', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = collectConsoleErrors(page);
    const scammer = uniqueAddress();
    await loginTenant(page);

    await page.goto('/dashboard/crypto/reports');
    await page.getByTestId('crypto-new-report').click(FIRST_VISIT);
    const dialog = page.getByTestId('crypto-report-form');
    await dialog.getByLabel('Scammer address').fill(scammer);
    await dialog.getByLabel('Amount lost').fill('4200');
    await dialog.getByLabel('What happened').fill('Met on a messaging app, moved savings to a fake trading platform.');
    await dialog.getByRole('button', { name: 'File report' }).click();
    const table = page.getByTestId('crypto-reports-table');
    const row = table.getByRole('row').filter({ hasText: scammer.slice(0, 10) });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Confirm' }).click();
    await expect(row).toContainText(/Confirmed/i);

    await page.goto('/dashboard/crypto/investigations');
    await page.getByTestId('crypto-new-investigation').click(FIRST_VISIT);
    const title = `E2E crypto investigation ${Date.now()}`;
    await page.getByLabel('Title').fill(title);
    await page.getByRole('button', { name: 'Open', exact: true }).click();
    await page.getByRole('link', { name: title }).click();
    await page.getByLabel('Wallet address').fill(scammer, FIRST_VISIT);
    await page.getByRole('button', { name: 'Add wallet' }).click();
    await expect(page.getByTestId('crypto-investigation-addresses')).toContainText(scammer.slice(0, 10), FIRST_VISIT);

    // The confirmed report labelled the wallet: its page now shows the label.
    await page.getByTestId('crypto-investigation-addresses').getByRole('link').first().click();
    await expect(page.getByTestId('crypto-labels')).toContainText(/Scam/, FIRST_VISIT);

    expect(errors).toEqual([]);
  });

  test('the typology library lists every scam type', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await loginTenant(page);
    await page.goto('/dashboard/crypto/typologies');
    const library = page.getByTestId('crypto-typologies');
    await expect(library).toContainText('Pig butchering', FIRST_VISIT);
    await expect(library).toContainText('Wallet drainer');
    await expect(library).toContainText('FIN-2023-PIGBUTCHERING');
    await page.getByLabel('Search typologies').fill('ATM');
    await expect(library).toContainText('Crypto ATM');
    await expect(library).not.toContainText('Pig butchering');
    expect(errors).toEqual([]);
  });

  test('a monitored wallet is re-screened on demand', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = collectConsoleErrors(page);
    await loginTenant(page);
    await page.goto('/dashboard/crypto/monitoring');
    const form = page.getByTestId('crypto-watch-form');
    await expect(form).toBeVisible(FIRST_VISIT);
    const reference = `e2e-${Date.now()}`;
    await form.getByLabel('Wallet address').fill(MULE);
    await form.getByLabel('Reference').fill(reference);
    await form.getByRole('button', { name: 'Add' }).click();

    const row = page.getByTestId('crypto-watchlist').getByRole('row').filter({ hasText: reference });
    await expect(row).toBeVisible(FIRST_VISIT);
    await row.getByRole('button', { name: 'Re-screen now' }).click();
    await expect(row).not.toContainText('Not yet', FIRST_VISIT);
    await expect(page.getByTestId('crypto-policy')).toBeVisible();

    await row.getByRole('button', { name: 'Stop monitoring' }).click();
    await expect(row).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('bulk screening scores each row and reports bad rows', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = collectConsoleErrors(page);
    await loginTenant(page);
    await page.goto('/dashboard/crypto/bulk');
    await page.getByLabel('Wallets CSV').fill(`chain,address,reference\nethereum,${MULE},cust-mule\nethereum,not-an-address,cust-bad`, FIRST_VISIT);
    await page.getByTestId('crypto-bulk-run').click();

    const results = page.getByTestId('crypto-bulk-results');
    await expect(results).toBeVisible(FIRST_VISIT);
    await expect(results.getByRole('row').filter({ hasText: 'cust-mule' })).toContainText(/High|Severe|Medium/i);
    await expect(results.getByRole('row').filter({ hasText: 'cust-bad' })).toContainText('Not a valid Ethereum address');
    expect(errors).toEqual([]);
  });

  test('a service address is declared and awaits platform verification', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = collectConsoleErrors(page);
    const address = uniqueAddress('5');
    await loginTenant(page);
    await page.goto('/dashboard/crypto/freeze-requests');
    const card = page.getByTestId('crypto-service-addresses');
    await expect(card).toBeVisible(FIRST_VISIT);
    await expect(page.getByTestId('crypto-freeze-incoming')).toBeVisible();

    await card.getByLabel('Service address').fill(address);
    await card.getByLabel('Name shown to requesters').fill('E2E Exchange');
    await card.getByRole('button', { name: 'Declare' }).click();
    const row = card.getByRole('row').filter({ hasText: 'E2E Exchange' }).filter({ hasText: address.slice(0, 8) });
    await expect(row).toContainText('Awaiting verification', FIRST_VISIT);

    await row.getByRole('button', { name: 'Withdraw declaration' }).click();
    await expect(row).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe('Crypto forensics detail pages', () => {
  test('a screening and a victim report each open on their own shareable page', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = collectConsoleErrors(page);
    await loginTenant(page);

    // Screen a wallet so the recent list has an entry, then open its recorded result.
    await page.goto('/dashboard/crypto');
    const form = page.getByTestId('crypto-screen-form');
    await form.getByLabel('Wallet address').fill(MULE, FIRST_VISIT);
    await form.getByRole('button', { name: 'Screen' }).click();
    await expect(page.getByTestId('crypto-verdict')).toBeVisible(FIRST_VISIT);
    await page.goto('/dashboard/crypto');
    await page.getByTestId('recent-screenings').getByRole('row').nth(1).getByRole('link').last().click(FIRST_VISIT);
    const screening = page.getByTestId('crypto-screening-detail');
    await expect(screening).toBeVisible(FIRST_VISIT);
    await expect(screening).toContainText(/Recommended: /);

    // File a report and open it.
    const scammer = uniqueAddress('3');
    await page.goto('/dashboard/crypto/reports');
    await page.getByTestId('crypto-new-report').click(FIRST_VISIT);
    const dialog = page.getByTestId('crypto-report-form');
    await dialog.getByLabel('Scammer address').fill(scammer);
    await dialog.getByLabel('What happened').fill('Fake support agent asked for a wallet transfer.');
    await dialog.getByRole('button', { name: 'File report' }).click();
    const row = page.getByTestId('crypto-reports-table').getByRole('row').filter({ hasText: scammer.slice(0, 10) });
    await row.getByRole('link').first().click();
    const detail = page.getByTestId('crypto-report-detail');
    await expect(detail).toBeVisible(FIRST_VISIT);
    await page.getByRole('button', { name: /Show/ }).click();
    await expect(page.getByTestId('crypto-report-story')).toContainText('Fake support agent');

    expect(errors).toEqual([]);
  });
});
