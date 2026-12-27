import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';

const BOOKING_URL = 'https://computicket.dk/kbhswc/booking?organizers=103829';

async function signIn(page: Page) {
  await page.goto('/');
  const logo = page.locator('.brand img');
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  // One border in focus, not a second one outside it
  await page.getByLabel('E-mail').focus();
  await expect(page.getByLabel('E-mail')).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
  await expect(page.getByLabel('E-mail')).toHaveCSS(
    'box-shadow',
    'rgb(44, 45, 48) 0px 0px 0px 1px',
  );
  await page.getByLabel('E-mail').fill('eva@example.dk');
  await page.getByLabel('Pinkode').fill('1234');
  await page.getByRole('button', { name: 'Log ind' }).click();
  await expect(page.getByRole('heading', { name: 'Din overvågningsliste' })).toBeVisible();
}

/** The rules of WCAG 2.1 A and AA that axe checks, and that nothing is wider than the screen. */
async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(', ')}`)).toEqual([]);
  const wider = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wider).toBe(0);
}

test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2027-01-10T12:00:00+01:00')));

test('a signed-out user signs in, and a wrong PIN is told', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('link', { name: 'Gå til Computicket' })).toHaveAttribute(
    'href',
    'https://computicket.dk/kbhswc',
  );
  await page.getByLabel('E-mail').fill('eva@example.dk');
  await page.getByLabel('Pinkode').fill('0000');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('E-mail eller pinkode er forkert');
  await expectAccessible(page);

  await page.getByLabel('Pinkode').fill('1234');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Din overvågningsliste' })).toBeVisible();
  await expect(page.getByRole('banner')).toContainText('Eva Eksempel');
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Log af' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

const save = (page: Page) => page.getByRole('button', { name: 'Overvåg', exact: true }).click();
const pick = (page: Page, day: string) => page.locator('#day').fill(day);

test('all times but the last of a day are watched, changed and removed', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: /kalender/i }).click();
  // The days before today can't be picked
  await expect(page.locator('button[data-value="2027-01-09"]')).toBeDisabled();
  // Nor those that are optaget, but the arrow keys still move over them
  const taken = page.getByRole('button', { name: /11.*januar.*optaget/ });
  await taken.click({ force: true });
  await expect(page.locator('#day')).toHaveValue('');
  await taken.press('ArrowLeft');
  await expect(page.locator('button[data-value="2027-01-10"]')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(taken).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#day')).toHaveValue('');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('button[data-value="2027-01-12"]')).toBeFocused();
  await expectAccessible(page);
  await page.locator('button[data-value="2027-01-16"]').click();
  await page.getByRole('button', { name: 'Vælg alle' }).click();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(5);
  await expect(page.getByText('Tiderne er vejledende')).toBeVisible();
  await page.getByRole('checkbox', { name: /19:00/ }).uncheck();
  await expectAccessible(page);
  await save(page);

  const watch = page.getByRole('listitem').filter({ hasText: 'lørdag d. 16. januar 2027' });
  await expect(watch).toContainText('Kl. 07:00, 09:30, 14:20 og 16:40');
  await expect(watch).toContainText('Venter på, at KAI åbner');
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(page.locator('#day')).toHaveValue('');
  await expectAccessible(page);

  await watch.getByRole('button', { name: /^Ret/ }).click();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(4);
  await page.getByRole('checkbox', { name: /07:00/ }).uncheck();
  await page.getByRole('button', { name: 'Gem ændringer' }).click();
  await expect(watch).toContainText('Kl. 09:30, 14:20 og 16:40');

  await watch.getByRole('button', { name: /^Fjern/ }).click();
  await expect(watch).toHaveCount(0);
});

test('the days that are open are only for information', async ({ page }) => {
  await signIn(page);
  const open = page.getByRole('complementary', { name: 'Åbent hos KAI nu' });
  await expect(open).toContainText(/man\. 11\. jan\.\s*Optaget/);
  await expect(open).toContainText(/ons\. 13\. jan\.\s*16:40 · 2 ledige/);
  await expect(open.getByRole('button')).toHaveCount(0);
  await expect(open.getByRole('link')).toHaveAttribute('href', BOOKING_URL);

  await pick(page, '11/01/2027');
  await expect(page.getByText('KAI har allerede åbnet for mandag d. 11.')).toBeVisible();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expectAccessible(page);
});

test('a watched day that opened with a free time links to where it is booked', async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('link', { name: 'Ledig kl. 16:40. Book nu' })).toHaveAttribute(
    'href',
    BOOKING_URL,
  );
  await expect(page.getByRole('button', { name: /^Ret/ })).toHaveCount(0);
  await page.getByRole('button', { name: /^Fjern/ }).click();
  await expect(page.getByText('Du overvåger ingen tider endnu.')).toBeVisible();
});

test('a day is watched with the keyboard alone', async ({ page }) => {
  await signIn(page);
  await page.locator('#day').focus();
  await page.keyboard.type('14/01/2027');
  await page.getByRole('checkbox', { name: '07:00' }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('listitem').filter({ hasText: 'torsdag d. 14.' })).toBeVisible();
});

test('a day that is not whole or has passed has no times to choose', async ({ page }) => {
  await signIn(page);
  for (const text of ['14/01', '31/02/2027', '09/01/2027']) {
    await pick(page, text);
    await page.locator('#day').press('Enter');
    await expect(page.getByRole('checkbox')).toHaveCount(0);
  }
});

test('no times is told, and not saved', async ({ page }) => {
  await signIn(page);
  await pick(page, '14/01/2027');
  await save(page);
  await expect(page.getByRole('alert')).toHaveText('Vælg mindst én tid');
});
