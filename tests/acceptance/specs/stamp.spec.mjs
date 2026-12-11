/* Playwright fixtures establish sessions even when their value is unused. */
/* eslint @typescript-eslint/no-unused-vars: ["warn", {"argsIgnorePattern": "^(suppliedUser|account)$"}] */
import { readFileSync } from 'node:fs';
import { test, expect, unwrap } from '../support/fixtures.mjs';
import { enterUpload, upload, describeDesign, generate, IMAGE } from '../support/browser.mjs';

async function balance(account) {
  return unwrap(await account.db.from('profiles').select('coins').eq('id', account.id).single(), 'Read coin balance').coins;
}

const generationRequest = request => request.url().endsWith('/api/generate-image') && request.method() === 'POST';
const generationForm = request => new Request(request.url(), {
  method: 'POST', headers: request.headers(), body: request.postDataBuffer(),
}).formData();
const referenceImage = () => ({ name: 'fox.png', mimeType: 'image/png', buffer: readFileSync(IMAGE) });
// The [acceptance:slow] mock waits 5 s, and the CI dev server can stall on a
// compile while it runs, so the 15 s action timeout is too tight.
const SLOW_GENERATION_TIMEOUT = 60_000;

test('FLOW-01 UP-02 upload is optional and canceling picker changes nothing', async ({ page, suppliedUser }) => {
  await enterUpload(page);
  await expect(page.getByRole('button', { name: /^skip upload$/i }).filter({ visible: true })).toBeEnabled();
  await page.getByLabel('File upload input').setInputFiles([]);
  await expect(page.getByAltText('Uploaded reference preview')).toHaveCount(0);
});
test('FLOW-04 Stamp it! in the header starts the flow over from inside the studio', async ({ page, account }) => {
  expect((await generate(page)).status()).toBe(200);
  await expect(page.getByAltText('Generated design result')).toBeVisible();
  await page.getByRole('link', { name: /start stamping process/i }).filter({ visible: true }).first().click();
  await expect(page).toHaveURL(/\/stamp$/);
  await expect(page.locator('[aria-current="step"]')).toHaveText(/entry/i);
  await enterUpload(page, { reload: false });
  await expect(page.getByAltText('Uploaded reference preview')).toHaveCount(0);
});
test('UP-01 UP-03 upload/remove/reselect the same image', async ({ page, suppliedUser }) => {
  await upload(page);
  await expect(page.getByRole('button', { name: /^next step$/i }).filter({ visible: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Remove uploaded file' }).click();
  await expect(page.getByAltText('Uploaded reference preview')).toHaveCount(0);
  await page.getByLabel('File upload input').setInputFiles(IMAGE);
  await expect(page.getByAltText('Uploaded reference preview')).toBeVisible();
});
for (const [label, name, mimeType, buffer] of [
  ['unsupported type', 'unsafe.svg', 'image/svg+xml', Buffer.from('<svg/>')],
  ['one byte too large', 'large.png', 'image/png', Buffer.alloc(10 * 1024 * 1024 + 1)],
]) {
  test(`UP-04 rejects ${label}`, async ({ page, suppliedUser }) => {
    await enterUpload(page);
    await page.getByLabel('File upload input').setInputFiles({ name, mimeType, buffer });
    await expect(page.getByAltText('Uploaded reference preview')).toHaveCount(0);
    await expect(page.getByText(/too large|invalid.*type|10MB|supported/i).filter({ visible: true }).first()).toBeVisible();
  });
}
for (const [label, buffer] of [['empty', Buffer.alloc(0)], ['corrupt', Buffer.from('not an image')]]) {
  test(`UP-05 rejects ${label} image before allowing progression`, async ({ page, suppliedUser }) => {
    await enterUpload(page);
    await page.getByLabel('File upload input').setInputFiles({ name: `${label}.png`, mimeType: 'image/png', buffer });
    await expect(page.getByAltText('Uploaded reference preview')).toHaveCount(0);
  });
}
test('GEN-09 guest generation is blocked at API', async ({ request }) => {
  const response = await request.post('/api/generate-image', { multipart: { prompt: 'A fox', image: { name: 'fox.png', mimeType: 'image/png', buffer: readFileSync(IMAGE) } } });
  expect(response.status()).toBe(401);
});
test('GEN-01 RES-01 ENV-03 mocked generation charges the real database once', async ({ page, account }) => {
  const before = await balance(account);
  expect((await generate(page)).status()).toBe(200);
  await expect(page.getByAltText('Generated design result')).toBeVisible();
  await expect.poll(() => balance(account)).toBe(before - 1);
  const history = await page.evaluate(() => JSON.parse(localStorage.getItem('stamp:generated-images')));
  expect(history.entries).toHaveLength(1);
  expect(history.entries[0].result.imageUrl).toMatch(/^data:image\/png;base64,/);
});
test('GEN-11 real coin refund after mocked provider failure', async ({ page, account }) => {
  const before = await balance(account);
  expect((await generate(page, '[acceptance:fail] A fox')).status()).toBe(500);
  await expect.poll(() => balance(account)).toBe(before);
});
for (const prompt of ['', '   ', 'a'.repeat(501)]) {
  test(`GEN-02 rejects invalid API prompt length=${prompt.length} without charge`, async ({ page, account }) => {
    const before = await balance(account);
    const response = await page.request.post('/api/generate-image', { multipart: { prompt, image: { name: 'fox.png', mimeType: 'image/png', buffer: readFileSync(IMAGE) } } });
    expect(response.status()).toBe(400);
    expect(await balance(account)).toBe(before);
  });
}
test('UP-06 valid prompt-only generation works without reference image', async ({ page, account }) => {
  const before = await balance(account);
  const response = await page.request.post('/api/generate-image', { multipart: { prompt: 'A red fox silhouette' } });
  expect(response.status()).toBe(200);
  expect(await balance(account)).toBe(before - 1);
});
test('UP-06 skipping the upload generates from the prompt alone', async ({ page, account }) => {
  const before = await balance(account);
  await enterUpload(page);
  await page.getByRole('button', { name: /^skip upload$/i }).filter({ visible: true }).click();
  await page.locator('textarea').fill('A red fox silhouette');
  const response = page.waitForResponse(r => generationRequest(r.request()));
  await page.getByRole('button', { name: /stamp it/i }).filter({ visible: true }).click();
  const generated = await response;
  expect(generated.status()).toBe(200);
  const form = await generationForm(generated.request());
  expect(form.has('image')).toBe(false);
  await expect(page.getByAltText('Generated design result')).toBeVisible();
  await expect.poll(() => balance(account)).toBe(before - 1);
});
test('GEN-06 skip editing opens Results and does not charge', async ({ page, account }) => {
  const before = await balance(account);
  await describeDesign(page);
  await page.getByRole('button', { name: /proceed without editing|use.*photo|skip.*editing/i }).filter({ visible: true }).click();
  await expect(page.locator('[aria-current="step"]')).toContainText(/results/i);
  await expect(page.getByRole('heading', { name: /your creation/i })).toBeInViewport({ ratio: 0.5 });
  await expect(page.getByRole('button', { name: /refine this design/i })).toHaveCount(0);
  expect(await balance(account)).toBe(before);
});
test('GEN-09 zero coins rejects direct generation', async ({ page, account }) => {
  await account.coins(0);
  const response = await page.request.post('/api/generate-image', { multipart: { prompt: 'A fox', image: { name: 'fox.png', mimeType: 'image/png', buffer: readFileSync(IMAGE) } } });
  expect(response.status()).toBe(402);
  expect(await balance(account)).toBe(0);
});
test('GEN-10 a running generation returns a conflict even after spending the last coin', async ({ page, account }) => {
  await account.coins(1);
  const running = page.request.post('/api/generate-image', { multipart: { prompt: '[acceptance:slow] A fox', image: referenceImage() }, timeout: SLOW_GENERATION_TIMEOUT });
  await expect.poll(() => balance(account)).toBe(0);
  const second = await page.request.post('/api/generate-image', { multipart: { prompt: 'A second fox', image: referenceImage() } });
  expect((await running).status()).toBe(200);
  expect(second.status()).toBe(409);
  expect(await second.json()).toEqual({ error: 'GENERATION_IN_PROGRESS' });
  expect(await balance(account)).toBe(0);
});
test('GEN-15 a running generation blocks refinement without charging an extra coin', async ({ page, account }) => {
  const initial = await generate(page);
  expect(initial.status()).toBe(200);
  await expect(page.getByAltText('Generated design result')).toBeVisible();
  await page.getByRole('button', { name: /refine this design/i }).click();
  await page.getByLabel('Refinement prompt').fill('Make the background blue');
  const submit = page.getByRole('button', { name: /refine my design/i });
  await expect(submit).toBeEnabled();

  const before = await balance(account);
  const running = page.request.post('/api/generate-image', { multipart: { prompt: '[acceptance:slow] A second fox', image: referenceImage() }, timeout: SLOW_GENERATION_TIMEOUT });
  await expect.poll(() => balance(account)).toBe(before - 1);
  const response = page.waitForResponse(r => generationRequest(r.request()));
  await submit.click();
  const second = await response;
  expect((await running).status()).toBe(200);
  expect(second.status()).toBe(409);
  expect(await second.json()).toEqual({ error: 'GENERATION_IN_PROGRESS' });
  await expect(page.getByRole('alert').filter({ hasText: /a design is already being generated/i })).toBeVisible();
  await expect(page.locator('[aria-current="step"]')).toContainText(/results/i);
  expect(await balance(account)).toBe(before - 1);
});
test('GEN-03 filter guidance reaches the prompt', async ({ page, account }) => {
  await describeDesign(page);
  await page.locator('textarea').fill('My fox');
  await page.getByRole('button', { name: /apply suggestion: vibrant/i }).filter({ visible: true }).click();
  const sent = page.waitForRequest(generationRequest);
  await page.getByRole('button', { name: /stamp it/i }).filter({ visible: true }).click();
  const form = await generationForm(await sent);
  const prompt = String(form.get('prompt'));
  await expect(page.getByAltText('Generated design result')).toBeVisible();
  expect(prompt).toContain('My fox');
  expect(prompt).toMatch(/vibrant/i);
  expect(prompt.match(/My fox/g)).toHaveLength(1);
});
for (const value of [0, 50, 100]) {
  test(`GEN-05 preservation ${value} reaches generation request`, async ({ page, account }) => {
    await describeDesign(page);
    await page.locator('textarea').fill('A fox');
    await page.locator('input[type="range"]').fill(String(value));
    const request = page.waitForRequest(r => r.url().endsWith('/api/generate-image'));
    await page.getByRole('button', { name: /stamp it/i }).filter({ visible: true }).click();
    const body = (await request).postData();
    expect(body).toMatch(new RegExp(`name="preservation"\\r?\\n\\r?\\n${value}\\r?\\n`));
    await expect(page.getByAltText('Generated design result')).toBeVisible();
  });
}
test('RES-03 Start over from my photo returns to description', async ({ page, account }) => {
  expect((await generate(page)).status()).toBe(200);
  await page.getByRole('button', { name: /start over from my photo/i }).click();
  await expect(page.locator('[aria-current="step"]')).toContainText(/describe/i);
  // The Results step stays mounted (inert) with its refine textarea, so name the Describe prompt.
  await expect(page.locator('#prompt-input')).toBeVisible();
});
test('GEN-16 refinement uses the generated design and adds a selected result for one coin', async ({ page, account }) => {
  const initial = await generate(page);
  expect(initial.status()).toBe(200);
  const { imageUrl: initialImage } = await initial.json();
  const result = page.getByAltText('Generated design result');
  await expect(result).toBeVisible();
  const gallery = page.getByRole('button', { name: /^select image \d+$/i });
  await expect(gallery).toHaveCount(0);
  const before = await balance(account);
  const refinedImage = `data:image/png;base64,${readFileSync(IMAGE).toString('base64')}`;
  expect(refinedImage === initialImage).toBe(false);
  // The model stub always returns the same PNG. Change only the successful
  // refinement image so the gallery can distinguish it; the real API still runs.
  await page.route('**/api/generate-image', async route => {
    const response = await route.fetch();
    if (!response.ok()) return route.fulfill({ response });
    await route.fulfill({ response, json: { ...await response.json(), imageUrl: refinedImage } });
  }, { times: 1 });

  await page.getByRole('button', { name: /refine this design/i }).click();
  const prompt = 'Make the background blue';
  await page.getByLabel('Refinement prompt').fill(prompt);
  const response = page.waitForResponse(r => generationRequest(r.request()));
  await page.getByRole('button', { name: /refine my design/i }).click();
  const refined = await response;
  expect(refined.status()).toBe(200);
  const form = await generationForm(refined.request());
  expect(form.get('mode')).toBe('refine');
  expect(form.get('prompt')).toBe(prompt);
  const image = form.get('image');
  expect(image).toBeInstanceOf(File);
  expect(Buffer.from(await image.arrayBuffer()).equals(Buffer.from(initialImage.split(',')[1], 'base64'))).toBe(true);
  await expect(page.locator('[aria-current="step"]')).toContainText(/results/i);
  await expect(result).toHaveAttribute('src', refinedImage);
  await expect(gallery).toHaveCount(2);
  await expect(gallery.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(gallery.nth(1)).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => balance(account)).toBe(before - 1);
});

test('GEN-17 failed refinement keeps the design and prompt on Results and refunds the coin', async ({ page, account }) => {
  const initial = await generate(page);
  expect(initial.status()).toBe(200);
  const { imageUrl: initialImage } = await initial.json();
  const before = await balance(account);
  await page.getByRole('button', { name: /refine this design/i }).click();
  const prompt = page.getByLabel('Refinement prompt');
  const failedPrompt = '[acceptance:fail] Make the background blue';
  await prompt.fill(failedPrompt);
  const response = page.waitForResponse(r => generationRequest(r.request()));
  await page.getByRole('button', { name: /refine my design/i }).click();

  expect((await response).status()).toBe(500);
  await expect(page.getByRole('alert').filter({ hasText: /couldn't refine your design.*coin was refunded/i })).toBeVisible();
  await expect(page.locator('[aria-current="step"]')).toContainText(/results/i);
  await expect(page.getByAltText('Generated design result')).toHaveAttribute('src', initialImage);
  await expect(prompt).toHaveValue(failedPrompt);
  await expect.poll(() => balance(account)).toBe(before);
});
