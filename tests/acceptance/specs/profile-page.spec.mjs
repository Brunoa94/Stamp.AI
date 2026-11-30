import { test, expect, client, unwrap } from '../support/fixtures.mjs';
import { assertNoHorizontalOverflow } from '../support/browser.mjs';
import { createHash } from 'node:crypto';

const toast = (page, type) => page.locator(`[data-sonner-toast][data-type="${type}"]`);
const card = (page, title) => page.locator('section').filter({ has: page.getByRole('heading', { name: title }) });
const personal = page => card(page, /personal information/i);
const security = page => card(page, /password & security/i);
const shipping = page => card(page, /shipping address/i);

async function readMetadata(account) {
  return unwrap(await account.admin.auth.admin.getUserById(account.id), 'Read user metadata').user.user_metadata;
}
async function seedMetadata(account, metadata) {
  unwrap(await account.admin.auth.admin.updateUserById(account.id, { user_metadata: metadata }), 'Seed user metadata');
}
async function signInWorks(env, email, password) {
  const { error } = await client(env).auth.signInWithPassword({ email, password });
  return !error;
}
// The profile is client rendered: wait for the account's email before acting,
// so a click never lands before the user has loaded.
async function gotoProfile(page, account) {
  await page.goto('/profile');
  await expect(personal(page).locator('#email')).toHaveValue(account.email, { timeout: 30000 });
}

test('AUTH-08 anonymous /profile does not expose private data', async ({ page }) => {
  await page.goto('/profile');
  await expect(page).toHaveURL(/\/\?redirectedFrom=/);
  await expect(page.getByRole('heading', { name: /personal information/i })).toHaveCount(0);
});

test('profile shows the signed-in account with nothing editable until asked', async ({ page, account }) => {
  await seedMetadata(account, { first_name: 'Ada', last_name: 'Lovelace' });
  await gotoProfile(page, account);
  await expect(page.getByRole('heading', { level: 1, name: /your profile/i })).toBeVisible();

  const info = personal(page);
  await expect(info.locator('#first_name')).toHaveValue('Ada');
  await expect(info.locator('#last_name')).toHaveValue('Lovelace');
  for (const field of ['#first_name', '#last_name', '#email']) await expect(info.locator(field)).toHaveAttribute('readonly', '');
  await expect(info.getByText(/email is locked/i)).toBeVisible();

  await expect(security(page).getByText(/we keep your password hidden/i)).toBeVisible();
  await expect(security(page).locator('input[type="password"]')).toHaveCount(0);

  await expect(shipping(page).getByText(/no address saved yet/i)).toBeVisible();
  await expect(shipping(page).getByRole('button', { name: /add address/i })).toBeVisible();
  await assertNoHorizontalOverflow(page);
});

test('personal information edits persist and cancel discards them', async ({ page, account }) => {
  await seedMetadata(account, { first_name: 'Ada', last_name: 'Lovelace' });
  await gotoProfile(page, account);
  const info = personal(page);

  await info.getByRole('button', { name: /^edit$/i }).click();
  await info.locator('#first_name').fill('Discarded');
  await info.getByRole('button', { name: /cancel/i }).click();
  await expect(info.locator('#first_name')).toHaveValue('Ada');
  await expect(info.locator('#first_name')).toHaveAttribute('readonly', '');
  expect((await readMetadata(account)).first_name).toBe('Ada');

  await info.getByRole('button', { name: /^edit$/i }).click();
  await info.locator('#first_name').fill('Grace');
  await info.locator('#last_name').fill('Hopper');
  await info.getByRole('button', { name: /save changes/i }).click();
  await expect(toast(page, 'success').first()).toBeVisible();
  await expect(info.locator('#first_name')).toHaveAttribute('readonly', '');

  const metadata = await readMetadata(account);
  expect([metadata.first_name, metadata.last_name]).toEqual(['Grace', 'Hopper']);
  await gotoProfile(page, account);
  await expect(personal(page).locator('#first_name')).toHaveValue('Grace');
  await expect(personal(page).locator('#last_name')).toHaveValue('Hopper');
});

test('shipping address is validated, saved to the account and shown after reload', async ({ page, account }) => {
  await gotoProfile(page, account);
  const address = shipping(page);
  await address.getByRole('button', { name: /add address/i }).click();

  await address.getByRole('button', { name: /save address/i }).click();
  for (const message of [/enter your first name/i, /enter your address/i, /enter your city/i, /zip or postal code/i, /pick your country/i]) {
    await expect(address.getByText(message).first()).toBeVisible();
  }
  expect((await readMetadata(account)).shipping_address).toBeUndefined();

  const saved = {
    first_name: 'Ada', last_name: 'Lovelace', email: account.email, phone: '+351912345678',
    address1: 'Rua Augusta 100', address2: '2 Esq', city: 'Lisbon', region: 'Lisboa', zip: '1100-053', country: 'PT',
  };
  for (const [field, value] of Object.entries(saved)) await address.locator(`#${field}`).fill(value);
  await address.getByRole('button', { name: /save address/i }).click();
  await expect(toast(page, 'success').filter({ hasText: /address saved/i })).toBeVisible();

  await expect(address.getByText('Rua Augusta 100')).toBeVisible();
  await expect(address.getByText('Lisbon, Lisboa 1100-053')).toBeVisible();
  await expect(address.getByText('Phone: +351912345678')).toBeVisible();
  await expect(address.getByRole('button', { name: /edit address/i })).toBeVisible();
  expect((await readMetadata(account)).shipping_address).toEqual(saved);

  await gotoProfile(page, account);
  await expect(shipping(page).getByText('Rua Augusta 100')).toBeVisible();
  await shipping(page).getByRole('button', { name: /edit address/i }).click();
  await expect(shipping(page).locator('#city')).toHaveValue('Lisbon');
  await shipping(page).getByRole('button', { name: /cancel/i }).click();
  await expect(shipping(page).getByText('Rua Augusta 100')).toBeVisible();
});

// Without a trusted proxy every local request shares the client IP "unknown",
// so all runs against the test project draw on one hourly password-change
// budget. Empty it so earlier runs cannot turn this test's requests into 429s.
async function resetPasswordIpLimit(account) {
  const identifier = createHash('sha256').update('unknown').digest('hex');
  unwrap(await account.admin.from('auth_email_rate_limits').delete().eq('scope', 'account-password:ip').eq('identifier_hash', identifier), 'Reset password-change IP limit');
}
async function openPasswordForm(page, account) {
  await gotoProfile(page, account);
  const panel = security(page);
  await panel.getByRole('button', { name: /change password/i }).click();
  await expect(panel.getByRole('button', { name: /update password/i })).toBeDisabled();
  return async (current, password, confirm) => {
    await panel.locator('#current_password').fill(current);
    await panel.locator('#new_password').fill(password);
    await panel.locator('#confirm_password').fill(confirm);
    await panel.getByRole('button', { name: /update password/i }).click();
  };
}

test('password change explains a mismatched confirmation', async ({ page, env, account }) => {
  const next = `Changed!${account.id.slice(0, 12)}`;
  const submit = await openPasswordForm(page, account);
  await submit(account.password, next, `${next}-typo`);
  await expect(toast(page, 'error').filter({ hasText: /passwords don't match/i })).toBeVisible();
  expect(await signInWorks(env, account.email, account.password)).toBe(true);
});

test('password change requires the current password and then replaces it', async ({ page, env, account }) => {
  const next = `Changed!${account.id.slice(0, 12)}`;
  await resetPasswordIpLimit(account);
  const submit = await openPasswordForm(page, account);

  const rejected = page.waitForResponse(r => r.url().endsWith('/api/account/password'));
  await submit('Wrong!password123', next, next);
  expect((await rejected).status()).toBe(403);
  await expect(toast(page, 'error').first()).toBeVisible();
  expect(await signInWorks(env, account.email, account.password)).toBe(true);

  const accepted = page.waitForResponse(r => r.url().endsWith('/api/account/password'));
  await submit(account.password, next, next);
  expect((await accepted).status()).toBe(200);
  await expect(toast(page, 'success').filter({ hasText: /password updated/i })).toBeVisible();
  await expect(security(page).locator('input[type="password"]')).toHaveCount(0);

  expect(await signInWorks(env, account.email, next)).toBe(true);
  expect(await signInWorks(env, account.email, account.password)).toBe(false);
});
