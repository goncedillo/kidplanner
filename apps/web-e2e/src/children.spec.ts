import { expect, test, type Page } from '@playwright/test';

const TOKEN_KEY = 'kidplanner.session-token';
const TOKEN = 'e2e-children-token';
const corsHeaders = {
  'access-control-allow-headers': 'Authorization, Content-Type',
  'access-control-allow-origin': 'http://localhost:4300',
};

type Child = {
  id: string;
  name: string;
  age: number | null;
  periodAmount: string | null;
  currency: 'money' | 'coins' | null;
  createdAt: string;
  updatedAt: string;
};

type NetworkOptions = {
  children?: Child[];
  listFails?: boolean;
  createFails?: boolean;
  editFails?: boolean;
  regenFails?: boolean;
};

async function setSession(page: Page) {
  await page.addInitScript(
    ([key, token]) => sessionStorage.setItem(key, token),
    [TOKEN_KEY, TOKEN],
  );
}

async function mockChildrenNetwork(page: Page, options: NetworkOptions = {}) {
  const children = [...(options.children ?? [])];
  let listFails = options.listFails ?? false;
  let createPostCount = 0;
  let regenCount = 0;
  const activeCodes = new Map<string, string>(
    children.map((item) => [item.id, `SEED-${item.id}-CODE`]),
  );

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
      await route.fulfill({
        status: 200,
        headers: corsHeaders,
        json: [
          {
            id: 'group-1',
            name: 'Casa',
            code: 'GROUP-1-READONLY',
            periodType: 'weekly',
          },
        ],
      });
      return;
    }

    if (pathname === '/api/groups/group-1/children') {
      if (request.method() === 'GET') {
        if (listFails) {
          await route.fulfill({
            status: 503,
            headers: corsHeaders,
            json: {},
          });
          return;
        }
        await route.fulfill({
          status: 200,
          headers: corsHeaders,
          json: children,
        });
        return;
      }

      if (request.method() === 'POST') {
        createPostCount += 1;
        if (options.createFails) {
          await route.fulfill({
            status: 503,
            headers: corsHeaders,
            json: {},
          });
          return;
        }
        const { names } = request.postDataJSON() as { names: string[] };
        const created = names.map((name, index) => {
          const position = children.length + index + 1;
          return {
            ...child(`child-${position}`, name),
            code: `ABCD-${String(position).padStart(4, '0')}-WXYZ`,
          };
        });
        created.forEach((item) => activeCodes.set(item.id, item.code));
        children.push(
          ...created.map((createdChild) => ({
            id: createdChild.id,
            name: createdChild.name,
            age: createdChild.age,
            periodAmount: createdChild.periodAmount,
            currency: createdChild.currency,
            createdAt: createdChild.createdAt,
            updatedAt: createdChild.updatedAt,
          })),
        );
        await route.fulfill({
          status: 201,
          headers: { ...corsHeaders, 'cache-control': 'no-store' },
          json: created,
        });
        return;
      }
    }

    const regenMatch = pathname.match(
      /^\/api\/groups\/group-1\/children\/(child-\d+)\/regenerate-code$/,
    );
    if (regenMatch && request.method() === 'POST') {
      regenCount += 1;
      const existing = children.find((item) => item.id === regenMatch[1]);
      if (options.regenFails || !existing) {
        await route.fulfill({ status: 503, headers: corsHeaders, json: {} });
        return;
      }
      const code = `NEWC-${String(regenCount).padStart(4, '0')}-WXYZ`;
      activeCodes.set(existing.id, code);
      await route.fulfill({
        status: 200,
        headers: { ...corsHeaders, 'cache-control': 'no-store' },
        json: { ...existing, code },
      });
      return;
    }

    const childMatch = pathname.match(
      /^\/api\/groups\/group-1\/children\/(child-\d+)$/,
    );
    if (childMatch && request.method() === 'PATCH') {
      if (options.editFails) {
        await route.fulfill({ status: 503, headers: corsHeaders, json: {} });
        return;
      }
      const index = children.findIndex((item) => item.id === childMatch[1]);
      const input = request.postDataJSON() as Pick<
        Child,
        'name' | 'age' | 'periodAmount' | 'currency'
      >;
      const updated = {
        ...children[index],
        ...input,
        updatedAt: '2026-12-08T00:00:00.000Z',
      };
      children[index] = updated;
      await route.fulfill({ status: 200, headers: corsHeaders, json: updated });
      return;
    }

    await route.abort('failed');
  });

  return {
    recoverList() {
      listFails = false;
    },
    getRegenCount() {
      return regenCount;
    },
    codeMatchesChild(childId: string, code: string) {
      return activeCodes.get(childId) === code;
    },
    getCreatePostCount() {
      return createPostCount;
    },
  };
}

function child(id: string, name: string): Child {
  return {
    id,
    name,
    age: null,
    periodAmount: null,
    currency: null,
    createdAt: '2026-12-07T00:00:00.000Z',
    updatedAt: '2026-12-07T00:00:00.000Z',
  };
}

async function openChildrenPage(
  page: Page,
  networkOptions: NetworkOptions = {},
) {
  await setSession(page);
  const network = await mockChildrenNetwork(page, networkOptions);
  await page.goto('/admin');
  await expect(
    page.getByRole('heading', { name: 'Casa', level: 2 }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Ver y añadir niños' }).click();
  await expect(page).toHaveURL(/\/admin\/groups\/group-1\/children$/);
  await expect(
    page.getByRole('heading', { name: 'Niños del grupo', level: 1 }),
  ).toBeVisible();
  return network;
}

async function addNames(page: Page, names: string[]) {
  for (const [index, name] of names.entries()) {
    const input = page.getByRole('textbox', {
      name: `Nombre ${index + 1}*`,
    });
    await input.fill(name);
    if (index < names.length - 1) {
      await page.getByRole('button', { name: 'Añadir otra fila' }).click();
    }
  }
  await page.getByRole('button', { name: 'Crear niños', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Códigos de acceso creados', level: 2 }),
  ).toBeVisible();
}

// FR-C01, FR-C02, FR-C03, BR-05: HTTP is mocked while the real route, UI and state transitions run.
test('FR-C01, FR-C02, BR-05: navigate, create three names and reveal each one-time code', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => undefined },
    });
  });
  await openChildrenPage(page);
  await addNames(page, ['Ana', 'Bruno', 'Carla']);

  const codes = page.locator('code');
  await expect(codes).toHaveCount(3);
  for (const [index, name] of ['Ana', 'Bruno', 'Carla'].entries()) {
    const card = page
      .getByRole('heading', { name, level: 3 })
      .first()
      .locator('..')
      .locator('..');
    await expect(card).toBeVisible();
    await expect(codes.nth(index)).toHaveText(
      `ABCD-${String(index + 1).padStart(4, '0')}-WXYZ`,
    );
  }

  const displayedCodes = await codes.allTextContents();
  const browserStorage = await page.evaluate(() =>
    JSON.stringify({
      localStorage: { ...localStorage },
      sessionStorage: { ...sessionStorage },
    }),
  );
  for (const code of displayedCodes) {
    expect(browserStorage).not.toContain(code);
  }

  await page.getByRole('button', { name: 'Copiar código' }).first().click();
  await expect(page.getByRole('status')).toHaveText('Código copiado.');

  await page
    .getByRole('button', { name: 'Ya he guardado los códigos' })
    .click();
  await expect(codes).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Niños añadidos', level: 2 }),
  ).toBeVisible();
  await expect(codes).toHaveCount(0);

  await page.getByRole('button', { name: 'Volver a los grupos' }).click();
  await page.getByRole('button', { name: 'Ver y añadir niños' }).click();
  await expect(
    page.getByRole('heading', { name: 'Ana', level: 3 }),
  ).toBeVisible();
  await expect(codes).toHaveCount(0);
});

test('FR-C03: edits name, age, amount and currency and persists after reload', async ({
  page,
}) => {
  await openChildrenPage(page, { children: [child('child-1', 'Ana')] });
  const childCard = page
    .getByRole('heading', { name: 'Ana', level: 3 })
    .locator('..')
    .locator('..');
  await childCard.getByRole('button', { name: 'Editar configuración' }).click();

  await childCard.getByLabel('Nombre').fill('Ana María');
  await childCard.getByLabel('Edad').fill('12');
  await childCard.getByLabel('Cantidad por periodo').fill('25.50');
  await childCard.getByRole('button', { name: 'Dinero' }).click();
  await childCard.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(
    childCard.getByRole('heading', { name: 'Ana María', level: 3 }),
  ).toBeVisible();
  await expect(childCard.getByText('12', { exact: true })).toBeVisible();
  await expect(childCard.getByText('25.50 de dinero')).toBeVisible();

  await page.reload();
  const persistedCard = page
    .getByRole('heading', { name: 'Ana María', level: 3 })
    .locator('..')
    .locator('..');
  await expect(persistedCard.getByText('12', { exact: true })).toBeVisible();
  await expect(persistedCard.getByText('25.50 de dinero')).toBeVisible();
});

test('FR-C01, FR-C02, FR-C03, BR-05: empty and request errors are recoverable', async ({
  page,
}) => {
  const network = await openChildrenPage(page, { listFails: true });
  await expect(page.getByText('No se pudieron cargar los niños')).toBeVisible();
  network.recoverList();
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Todavía no hay niños')).toBeVisible();

  await page.getByRole('button', { name: 'Crear niños', exact: true }).click();
  await expect(page.getByText('Escribe un nombre.')).toBeVisible();

  await page.unroute('**/api/**');
  const failedNetwork = await mockChildrenNetwork(page, { createFails: true });
  await page
    .getByRole('textbox', { name: 'Nombre 1*' })
    .fill('Nombre conservado');
  await page.getByRole('button', { name: 'Crear niños', exact: true }).click();
  await expect(
    page.getByText('No se pudo confirmar la creación'),
  ).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Nombre 1*' })).toHaveValue(
    'Nombre conservado',
  );
  // FR-C02, BR-05: ambiguous creation failures must not be automatically retried.
  expect(failedNetwork.getCreatePostCount()).toBe(1);
});

test('FR-C03, NFR-04: edit and add forms manage keyboard focus and save errors', async ({
  page,
}) => {
  await openChildrenPage(page, {
    children: [child('child-1', 'Ana')],
    editFails: true,
  });
  const addButton = page.getByRole('button', { name: 'Añadir otra fila' });
  await addButton.focus();
  await addButton.press('Enter');
  await expect(page.getByRole('textbox', { name: 'Nombre 2*' })).toBeVisible();
  const removeButton = page.getByRole('button', { name: 'Eliminar nombre 2' });
  await removeButton.focus();
  await removeButton.press('Enter');
  await expect(page.getByRole('textbox', { name: 'Nombre 2*' })).toHaveCount(0);

  const editButton = page.getByRole('button', { name: 'Editar configuración' });
  await editButton.focus();
  await editButton.press('Enter');
  const card = page
    .getByRole('heading', { name: 'Ana', level: 3 })
    .locator('..')
    .locator('..');
  await expect(card.getByLabel('Nombre')).toBeVisible();
  await card.getByLabel('Nombre').fill('Ana actualizada');
  await card.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(
    card.getByText('No se pudieron guardar los cambios'),
  ).toBeVisible();
  await expect(card.getByLabel('Nombre')).toHaveValue('Ana actualizada');
});

test('FR-C01, FR-C02, FR-C03, NFR-04, BR-05: long names and success message fit responsive layouts', async ({
  page,
}) => {
  const longName = 'A'.repeat(80);
  await openChildrenPage(page);

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 768, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.getByRole('textbox', { name: 'Nombre 1*' }).fill(longName);
    await page
      .getByRole('button', { name: 'Crear niños', exact: true })
      .click();
    await expect(
      page.getByText(longName, { exact: true }).first(),
    ).toBeVisible();
    await expect(
      page.getByText(
        'Guarda estos códigos ahora. Solo se muestran una vez: al recargar o volver a abrir esta página ya no estarán disponibles. Esta versión no puede recuperarlos.',
      ),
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

    const controls = page.locator('button:visible, input:visible');
    const heights = await controls.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().height),
    );
    expect(heights.length).toBeGreaterThan(0);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);

    if (viewport.width === 390) {
      await page.reload();
    }
  }
});

test('FR-C04, BR-06: regenerates a code, shows the new one once and nothing persists', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => undefined },
    });
  });
  const network = await openChildrenPage(page);
  await addNames(page, ['Ana']);
  const oldCode = (await page.locator('code').first().textContent()) ?? '';
  expect(network.codeMatchesChild('child-1', oldCode)).toBe(true);
  await page
    .getByRole('button', { name: 'Ya he guardado los códigos' })
    .click();

  await page.getByRole('button', { name: 'Regenerar código de Ana' }).click();
  await expect(page.getByText('¿Regenerar el código?')).toBeVisible();
  expect(network.getRegenCount()).toBe(0);
  await page.getByRole('button', { name: 'Sí, regenerar código' }).click();

  await expect(
    page.getByRole('heading', { name: 'Código de acceso nuevo', level: 2 }),
  ).toBeVisible();
  const newCode = (await page.locator('code').first().textContent()) ?? '';
  expect(newCode).toBe('NEWC-0001-WXYZ');
  expect(newCode).not.toBe(oldCode);
  // BR-06: this checks mock state only; API invalidation is covered by integration tests.
  expect(network.codeMatchesChild('child-1', oldCode)).toBe(false);
  expect(network.codeMatchesChild('child-1', newCode)).toBe(true);
  expect(network.getRegenCount()).toBe(1);

  const storage = await page.evaluate(() =>
    JSON.stringify({ ...localStorage, ...sessionStorage }),
  );
  expect(storage).not.toContain(newCode);
  await page.getByRole('button', { name: 'Copiar código' }).click();
  await expect(page.getByRole('status')).toHaveText('Código copiado.');

  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Ana', level: 3 }),
  ).toBeVisible();
  await expect(page.locator('code')).toHaveCount(0);
  await expect(page.getByText(newCode)).toHaveCount(0);
});

test('FR-C04: cancel does not regenerate; failure is not retried and shows no code', async ({
  page,
}) => {
  const network = await openChildrenPage(page, {
    children: [child('child-1', 'Ana')],
    regenFails: true,
  });
  await page.getByRole('button', { name: 'Regenerar código de Ana' }).click();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  expect(network.getRegenCount()).toBe(0);

  await page.getByRole('button', { name: 'Regenerar código de Ana' }).click();
  await page.getByRole('button', { name: 'Sí, regenerar código' }).click();
  await expect(
    page.getByText('No se pudo confirmar la regeneración'),
  ).toBeVisible();
  expect(network.getRegenCount()).toBe(1);
  await expect(page.locator('code')).toHaveCount(0);
});

test('FR-C04, NFR-04: regenerate flow fits 390x844 with 44 px controls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openChildrenPage(page, {
    children: [child('child-1', 'A'.repeat(80))],
  });
  await page.getByRole('button', { name: /^Regenerar código de/ }).click();
  await page.getByRole('button', { name: 'Sí, regenerar código' }).click();
  await expect(page.locator('code')).toHaveCount(1);

  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(0);
  const heights = await page
    .locator('button:visible, input:visible')
    .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
});
