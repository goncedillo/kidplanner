import { expect, test, type Page } from '@playwright/test';

const TOKEN_KEY = 'kidplanner.session-token';
const TOKEN = 'e2e-groups-token';
const corsHeaders = {
  'access-control-allow-headers': 'Authorization, Content-Type',
  'access-control-allow-origin': 'http://localhost:4300',
};

type Group = {
  id: string;
  name: string;
  code: string;
  periodType: 'weekly';
};

async function setSession(page: Page) {
  await page.addInitScript(
    ([key, token]) => sessionStorage.setItem(key, token),
    [TOKEN_KEY, TOKEN],
  );
}

async function mockGroupsNetwork(
  page: Page,
  options: { listFails?: boolean; createFails?: boolean } = {},
) {
  const groups: Group[] = [];
  let listFails = options.listFails ?? false;
  let createFails = options.createFails ?? false;

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders });
      return;
    }

    const pathname = new URL(request.url()).pathname;
    if (pathname === '/api/me') {
      await route.fulfill({
        status: 200,
        headers: corsHeaders,
        json: { id: 'e2e-admin', email: 'admin@example.test', name: 'Admin' },
      });
      return;
    }

    if (pathname === '/api/groups' && request.method() === 'GET') {
      if (listFails) {
        await route.fulfill({ status: 503, headers: corsHeaders, json: {} });
        return;
      }
      await route.fulfill({ status: 200, headers: corsHeaders, json: groups });
      return;
    }

    if (pathname === '/api/groups' && request.method() === 'POST') {
      if (createFails) {
        await route.fulfill({ status: 503, headers: corsHeaders, json: {} });
        return;
      }
      const body = request.postDataJSON() as { name: string };
      const group: Group = {
        id: `group-${groups.length + 1}`,
        name: body.name,
        code: `GROUP-${groups.length + 1}-READONLY`,
        periodType: 'weekly',
      };
      groups.push(group);
      await route.fulfill({ status: 201, headers: corsHeaders, json: group });
      return;
    }

    await route.abort('failed');
  });

  return {
    recoverList() {
      listFails = false;
    },
    failCreate() {
      createFails = true;
    },
  };
}

async function openCreateModal(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Crear un grupo' });
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Crear grupo' }).first().click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Nombre del grupo')).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Crear grupo', exact: true }),
  ).toBeVisible();
}

async function expectReadOnlyGroup(page: Page, name: string, code: string) {
  const card = page
    .getByRole('heading', { name, level: 2 })
    .locator('..')
    .locator('..');
  await expect(card.getByText(code)).toBeVisible();
  await expect(card.getByText('Semanal')).toBeVisible();
  await expect(card.getByRole('textbox')).toHaveCount(0);
  await expect(card.getByRole('button', { name: /copiar/i })).toHaveCount(0);
}

async function seedGroups(page: Page, names = ['Casa', 'Verano']) {
  await setSession(page);
  const network = await mockGroupsNetwork(page);
  await page.goto('/admin');
  await expect(page.getByText('Aún no tienes grupos')).toBeVisible();
  for (const name of names) {
    await openCreateModal(page);
    const dialog = page.getByRole('dialog', { name: 'Crear un grupo' });
    await dialog.getByLabel('Nombre del grupo').fill(name);
    await dialog.getByLabel('Nombre del grupo').press('Enter');
    await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
    await expect(dialog).toHaveCount(0);
  }
  return network;
}

test('FR-G02, FR-G03, BR-04: creates two persistent read-only weekly groups', async ({
  page,
}) => {
  // Mock only HTTP so the real auth restore, groups client and modal remain exercised.
  await setSession(page);
  await mockGroupsNetwork(page);
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible();
  await expect(page.getByText('Aún no tienes grupos')).toBeVisible();

  await openCreateModal(page);
  let dialog = page.getByRole('dialog', { name: 'Crear un grupo' });
  await dialog.getByLabel('Nombre del grupo').fill('Casa');
  await dialog.getByLabel('Nombre del grupo').press('Enter');
  await expect(
    page.getByText('El grupo Casa se ha creado correctamente.'),
  ).toBeVisible();
  await expect(dialog).toHaveCount(0);

  await openCreateModal(page);
  dialog = page.getByRole('dialog', { name: 'Crear un grupo' });
  await dialog.getByLabel('Nombre del grupo').fill('Verano');
  await dialog
    .getByRole('button', { name: 'Crear grupo', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Verano', level: 2 }),
  ).toBeVisible();
  await expect(dialog).toHaveCount(0);

  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Casa', level: 2 }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Verano', level: 2 }),
  ).toBeVisible();
  await expectReadOnlyGroup(page, 'Casa', 'GROUP-1-READONLY');
  await expectReadOnlyGroup(page, 'Verano', 'GROUP-2-READONLY');
});

test('FR-G02, FR-G03, D-51, NFR-04: long success name does not overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setSession(page);
  await mockGroupsNetwork(page);
  await page.goto('/admin');
  await expect(page.getByText('Aún no tienes grupos')).toBeVisible();

  const longName = 'a'.repeat(80);
  await openCreateModal(page);
  const dialog = page.getByRole('dialog', { name: 'Crear un grupo' });
  await dialog.getByLabel('Nombre del grupo').fill(longName);
  await dialog.getByLabel('Nombre del grupo').press('Enter');
  await expect(
    page.getByText(`El grupo ${longName} se ha creado correctamente.`),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(0);
});

test('FR-G02, NFR-04: empty, validation and request errors are recoverable', async ({
  page,
}) => {
  await setSession(page);
  const network = await mockGroupsNetwork(page, { listFails: true });
  await page.goto('/admin');
  await expect(
    page.getByText('No se pudieron cargar los grupos'),
  ).toBeVisible();

  network.recoverList();
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Aún no tienes grupos')).toBeVisible();

  await openCreateModal(page);
  let dialog = page.getByRole('dialog', { name: 'Crear un grupo' });
  await dialog.getByLabel('Nombre del grupo').press('Enter');
  await expect(
    dialog.getByText('Escribe un nombre para el grupo.'),
  ).toBeVisible();
  await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(dialog).toHaveCount(0);

  await openCreateModal(page);
  dialog = page.getByRole('dialog', { name: 'Crear un grupo' });
  const eightyCharacters = 'a'.repeat(80);
  await dialog.getByLabel('Nombre del grupo').fill(`${eightyCharacters}a`);
  await dialog.getByLabel('Nombre del grupo').press('Enter');
  await expect(
    dialog.getByText('El nombre no puede superar los 80 caracteres.'),
  ).toBeVisible();
  await dialog.getByLabel('Nombre del grupo').fill(eightyCharacters);
  await dialog.getByLabel('Nombre del grupo').press('Enter');
  await expect(
    page.getByRole('heading', { name: eightyCharacters, level: 2 }),
  ).toBeVisible();
  await expect(dialog).toHaveCount(0);

  network.failCreate();
  await openCreateModal(page);
  dialog = page.getByRole('dialog', { name: 'Crear un grupo' });
  await dialog.getByLabel('Nombre del grupo').fill('Conservar nombre');
  await dialog.getByLabel('Nombre del grupo').press('Enter');
  await expect(dialog.getByText('No se pudo crear el grupo')).toBeVisible();
  await expect(dialog.getByLabel('Nombre del grupo')).toHaveValue(
    'Conservar nombre',
  );
});

test('FR-G02, NFR-03, NFR-04: modal manages keyboard focus', async ({
  page,
}) => {
  await setSession(page);
  await mockGroupsNetwork(page);
  await page.goto('/admin');
  await expect(page.getByText('Aún no tienes grupos')).toBeVisible();

  const trigger = page.getByRole('button', { name: 'Crear grupo' }).first();
  await trigger.focus();
  await trigger.press('Enter');
  await expect(page.getByLabel('Nombre del grupo')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test('FR-G02, FR-G03, BR-04, NFR-04: groups layout is responsive', async ({
  page,
}) => {
  const longName = 'a'.repeat(80);
  await seedGroups(page, [longName, 'Verano']);

  for (const viewport of [
    { width: 390, height: 844, columns: 1 },
    { width: 768, height: 844, columns: 2 },
  ]) {
    await page.setViewportSize(viewport);
    await openCreateModal(page);
    const dialog = page.getByRole('dialog', { name: 'Crear un grupo' });
    const nameInput = dialog.getByLabel('Nombre del grupo');
    expect((await nameInput.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await expect(dialog).toHaveCount(0);

    const heading = page.getByRole('heading', { name: 'Mis grupos' });
    const createButton = page
      .getByRole('button', { name: 'Crear grupo' })
      .first();
    const cards = page
      .getByRole('heading', { level: 2 })
      .filter({ hasText: new RegExp(`^(${longName}|Verano)$`) })
      .locator('..')
      .locator('..');

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      )
      .toBeLessThanOrEqual(0);

    const headingBox = await heading.boundingBox();
    const buttonBox = await createButton.boundingBox();
    expect(headingBox).not.toBeNull();
    expect(buttonBox).not.toBeNull();
    if (viewport.columns === 1) {
      expect(buttonBox!.y).toBeGreaterThanOrEqual(
        headingBox!.y + headingBox!.height,
      );
    } else {
      expect(buttonBox!.y).toBeLessThan(headingBox!.y + headingBox!.height);
    }
    expect(buttonBox!.height).toBeGreaterThanOrEqual(44);

    const boxes = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const { x, y, width } = element.getBoundingClientRect();
        return { x, y, width };
      }),
    );
    expect(boxes).toHaveLength(2);
    if (viewport.columns === 1) {
      expect(boxes[1].y).toBeGreaterThan(boxes[0].y);
    } else {
      expect(boxes[1].y).toBeCloseTo(boxes[0].y, 0);
      expect(boxes[1].x).toBeGreaterThan(boxes[0].x);
    }
    expect(boxes[0].width).toBeLessThan(viewport.width);
  }
});
