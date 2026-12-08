import { expect, test } from '@playwright/test';

test('home shows both entry points and navigates to admin', async ({
  page,
}) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Bienvenido a KidPlanner' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Soy administrador' }).click();
  await expect(page).toHaveURL(/\/admin\/sign-in$/);
  await expect(
    page.getByRole('heading', {
      name: 'Tareas y recompensas, en familia',
    }),
  ).toBeVisible();
});

test('unknown route shows 404 and returns home', async ({ page }) => {
  await page.goto('/no-existe');
  await expect(
    page.getByRole('heading', { name: 'Página no encontrada' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Volver al inicio' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('PWA manifest is valid', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest');
  expect(res.ok()).toBeTruthy();
  const manifest = await res.json();
  expect(manifest.display).toBe('standalone');
  expect(manifest.name).toBe('KidPlanner');
});
