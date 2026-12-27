import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';

async function signIn(page: Page) {
  await page.goto('/');
  await page.getByLabel('E-mail').fill('ejer@example.dk');
  await page.getByLabel('Pinkode').fill('1234');
  await page.getByRole('button', { name: 'Log ind' }).click();
  await expect(page.getByRole('heading', { name: 'Dine ønsker' })).toBeVisible();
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
  await page.getByLabel('E-mail').fill('ejer@example.dk');
  await page.getByLabel('Pinkode').fill('0000');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('E-mail eller pinkode er forkert');
  await expectAccessible(page);

  await page.getByLabel('Pinkode').fill('1234');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Dine ønsker' })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Log af' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('a wish is made with the calendar, and deleted', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: /kalender/i }).click();
  // The days before today can't be picked
  await expect(page.locator('button[data-value="2027-01-09"]')).toBeDisabled();
  await expectAccessible(page);
  await page.locator('button[data-value="2027-01-16"]').click();
  await expect(page.locator('#day')).toHaveValue('16/01/2027');
  await expect(page.getByText('Weekend', { exact: true })).toBeVisible();

  await page.getByLabel('Fra', { exact: true }).selectOption('16:00');
  await page.getByLabel('Til', { exact: true }).selectOption('20:00');
  await page.getByRole('button', { name: 'Giv mig besked' }).click();
  const wish = page.getByRole('listitem').filter({ hasText: 'lørdag d. 16. januar 2027' });
  await expect(wish).toContainText('Kl. 16:00–20:00');
  await expect(wish.getByText('Venter på en ledig tid')).toBeVisible();
  await expect(page.locator('#day')).toHaveValue('');
  await expectAccessible(page);

  await page.getByRole('button', { name: /^Slet/ }).click();
  await expect(page.getByText('Du har ingen ønsker endnu.')).toBeVisible();
});

test('a wish is made with the keyboard alone', async ({ page }) => {
  await signIn(page);
  await page.locator('#day').focus();
  await page.keyboard.type('14/01/2027');
  await expect(page.getByText('Hverdag', { exact: true })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByText('torsdag d. 14. januar 2027')).toBeVisible();
});

test('a day that is not whole or has passed is told, and not sent', async ({ page }) => {
  await signIn(page);
  for (const text of ['', '14/01', '31/02/2027', '09/01/2027']) {
    await page.locator('#day').fill(text);
    await page.getByRole('button', { name: 'Giv mig besked' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByText('Du har ingen ønsker endnu.')).toBeVisible();
  }
});

test('a wish with a free time links to where it is booked', async ({ page }) => {
  await signIn(page);
  for (const day of ['14/01/2027', '15/01/2027']) {
    await page.locator('#day').fill(day);
    await page.getByRole('button', { name: 'Giv mig besked' }).click();
    await expect(page.locator('#day')).toHaveValue('');
  }
  await expect(page.getByRole('link', { name: 'Ledig kl. 07:00. Book nu' })).toHaveAttribute(
    'href',
    'https://computicket.dk/kbhswc',
  );
  await expectAccessible(page);
});
