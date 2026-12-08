import { expect, test } from '@playwright/test';

const TOKEN_KEY = 'kidplanner.session-token';
const TOKEN = 'e2e-session-token';

test('FR-G01: OTP sign-in persists in sessionStorage, survives reload and signs out', async ({
  page,
}) => {
  // FR-G01: VITE_AUTH_TEST_MODE is the mocked mail transport seam; no Google UI or real mail is used.
  await page.goto('/admin/sign-in');

  await page.getByLabel('Correo electrónico').fill('admin@example.test');
  await page.getByLabel('Correo electrónico').press('Enter');
  await expect(
    page.getByText('Hemos enviado un código de 6 cifras a admin@example.test.'),
  ).toBeVisible();
  const otpInput = page.getByTestId('admin-otp-input');
  await expect(otpInput).toBeVisible();

  await otpInput.fill('123456');
  await otpInput.press('Enter');
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole('heading', { name: 'Panel de administración' }),
  ).toBeVisible();

  expect(await page.evaluate((key) => sessionStorage.getItem(key), TOKEN_KEY)).toBe(
    TOKEN,
  );
  expect(await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY)).toBeNull();

  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Panel de administración' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/admin\/sign-in$/);
  expect(await page.evaluate((key) => sessionStorage.getItem(key), TOKEN_KEY)).toBeNull();

  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/sign-in$/);
});

test('FR-G01: unauthenticated admin request redirects to sign-in', async ({
  page,
}) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/sign-in$/);
});
