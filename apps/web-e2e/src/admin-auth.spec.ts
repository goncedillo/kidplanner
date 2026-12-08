import { expect, test, type Page } from '@playwright/test';

const TOKEN_KEY = 'kidplanner.session-token';
const TOKEN = 'e2e-session-token';
const corsHeaders = {
  'access-control-allow-headers': 'Authorization, Content-Type',
  'access-control-allow-origin': 'http://localhost:4300',
};

async function mockAuthNetwork(page: Page) {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    switch (new URL(request.url()).pathname) {
      case '/api/auth/email-otp/send-verification-otp':
        await route.fulfill({
          status: 200,
          headers: corsHeaders,
          json: { ok: true },
        });
        return;
      case '/api/auth/sign-in/email-otp':
        await route.fulfill({
          status: 200,
          headers: {
            ...corsHeaders,
            'access-control-expose-headers': 'set-auth-token',
            'set-auth-token': TOKEN,
          },
          json: { ok: true },
        });
        return;
      case '/api/auth/sign-out':
        await route.fulfill({
          status: 200,
          headers: corsHeaders,
          json: { ok: true },
        });
        return;
      case '/api/me': {
        const authorized =
          request.headers().authorization === `Bearer ${TOKEN}`;
        await route.fulfill({
          status: authorized ? 200 : 401,
          headers: corsHeaders,
          json: authorized
            ? { id: 'e2e-user', email: 'admin@example.test', name: 'Admin' }
            : { message: 'Unauthorized' },
        });
        return;
      }
      default:
        await route.abort('failed');
    }
  });
}

test('FR-G01: OTP sign-in persists in sessionStorage, survives reload and signs out', async ({
  page,
}) => {
  // FR-G01, D-09: mock only HTTP; the client still stores and restores the real token.
  await mockAuthNetwork(page);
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

  expect(
    await page.evaluate((key) => sessionStorage.getItem(key), TOKEN_KEY),
  ).toBe(TOKEN);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), TOKEN_KEY),
  ).toBeNull();

  await page.reload();
  expect(
    await page.evaluate((key) => sessionStorage.getItem(key), TOKEN_KEY),
  ).toBe(TOKEN);
  await expect(
    page.getByRole('heading', { name: 'Panel de administración' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/admin\/sign-in$/);
  expect(
    await page.evaluate((key) => sessionStorage.getItem(key), TOKEN_KEY),
  ).toBeNull();

  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/sign-in$/);
});

test('FR-G01: unauthenticated admin request redirects to sign-in', async ({
  page,
}) => {
  await mockAuthNetwork(page);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/sign-in$/);
});
