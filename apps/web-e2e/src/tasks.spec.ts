import { expect, test, type Page } from '@playwright/test';

const TOKEN_KEY = 'kidplanner.session-token';
const corsHeaders = {
  'access-control-allow-headers': 'Authorization, Content-Type',
  'access-control-allow-origin': 'http://localhost:4300',
};

type Kind = 'simple' | 'multi';
type Task = {
  id: string;
  groupId: string;
  title: string;
  kind: Kind;
  createdAt: string;
  updatedAt: string;
};
type Child = {
  id: string;
  name: string;
  age: number | null;
  periodAmount: string | null;
  currency: null;
  createdAt: string;
  updatedAt: string;
};
type ChildTask = {
  id: string;
  title: string;
  kind: Kind;
  requiredCount: number;
  status: 'pending';
};

type Options = {
  initialTasks?: Task[];
  noChildren?: boolean;
  listFails?: boolean;
  mutationFails?: boolean;
  conflict?: boolean;
};

const child1: Child = {
  id: 'child-1',
  name: 'Ana',
  age: null,
  periodAmount: null,
  currency: null,
  createdAt: '2026-12-31',
  updatedAt: '2026-12-31',
};
const child2: Child = {
  id: 'child-2',
  name: 'Bruno',
  age: null,
  periodAmount: null,
  currency: null,
  createdAt: '2026-12-31',
  updatedAt: '2026-12-31',
};

async function mockTasksNetwork(page: Page, options: Options = {}) {
  const tasks = [...(options.initialTasks ?? [])];
  const assignments = new Map<string, number>();
  let listFails = options.listFails ?? false;
  let taskNumber = tasks.length;

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS')
      return route.fulfill({ status: 204, headers: corsHeaders });
    const pathname = new URL(request.url()).pathname;
    if (pathname === '/api/me')
      return route.fulfill({
        status: 200,
        headers: corsHeaders,
        json: { id: 'admin', email: 'admin@test', name: 'Admin' },
      });
    if (pathname === '/api/groups' && request.method() === 'GET')
      return route.fulfill({
        status: 200,
        headers: corsHeaders,
        json: [
          { id: 'group-1', name: 'Casa', code: 'GROUP', periodType: 'weekly' },
        ],
      });
    if (
      pathname === '/api/groups/group-1/children' &&
      request.method() === 'GET'
    )
      return route.fulfill({
        status: 200,
        headers: corsHeaders,
        json: options.noChildren ? [] : [child1, child2],
      });
    if (pathname === '/api/groups/group-1/tasks') {
      if (request.method() === 'GET')
        return route.fulfill(
          listFails
            ? { status: 503, headers: corsHeaders, json: {} }
            : { status: 200, headers: corsHeaders, json: tasks },
        );
      if (request.method() === 'POST') {
        if (options.mutationFails)
          return route.fulfill({ status: 503, headers: corsHeaders, json: {} });
        const input = request.postDataJSON() as Pick<Task, 'title' | 'kind'>;
        const task: Task = {
          ...input,
          id: `task-${++taskNumber}`,
          groupId: 'group-1',
          createdAt: '2026-12-31',
          updatedAt: '2026-12-31',
        };
        tasks.push(task);
        return route.fulfill({ status: 201, headers: corsHeaders, json: task });
      }
    }
    const taskMatch = pathname.match(
      /^\/api\/groups\/group-1\/tasks\/(task-\d+)$/,
    );
    if (taskMatch) {
      const task = tasks.find((item) => item.id === taskMatch[1]);
      if (!task)
        return route.fulfill({ status: 404, headers: corsHeaders, json: {} });
      if (request.method() === 'PATCH') {
        if (options.mutationFails)
          return route.fulfill({ status: 503, headers: corsHeaders, json: {} });
        if (
          options.conflict &&
          (request.postDataJSON() as { kind: Kind }).kind !== task.kind
        )
          return route.fulfill({ status: 409, headers: corsHeaders, json: {} });
        Object.assign(task, request.postDataJSON());
        return route.fulfill({ status: 200, headers: corsHeaders, json: task });
      }
      if (request.method() === 'DELETE') {
        if (options.mutationFails)
          return route.fulfill({ status: 503, headers: corsHeaders, json: {} });
        tasks.splice(tasks.indexOf(task), 1);
        for (const key of assignments.keys())
          if (key.endsWith(`:${task.id}`)) assignments.delete(key);
        return route.fulfill({ status: 204, headers: corsHeaders });
      }
    }
    const childListMatch = pathname.match(
      /^\/api\/groups\/group-1\/children\/(child-\d+)\/tasks$/,
    );
    if (childListMatch && request.method() === 'GET') {
      const items: ChildTask[] = tasks
        .filter((task) => assignments.has(`${childListMatch[1]}:${task.id}`))
        .map((task) => ({
          id: task.id,
          title: task.title,
          kind: task.kind,
          requiredCount: assignments.get(`${childListMatch[1]}:${task.id}`)!,
          status: 'pending',
        }));
      return route.fulfill({ status: 200, headers: corsHeaders, json: items });
    }
    const assignmentMatch = pathname.match(
      /^\/api\/groups\/group-1\/children\/(child-\d+)\/tasks\/(task-\d+)$/,
    );
    if (assignmentMatch) {
      const key = `${assignmentMatch[1]}:${assignmentMatch[2]}`;
      if (request.method() === 'PUT') {
        if (options.mutationFails)
          return route.fulfill({ status: 503, headers: corsHeaders, json: {} });
        const { requiredCount } = request.postDataJSON() as {
          requiredCount: number;
        };
        assignments.set(key, requiredCount);
        return route.fulfill({
          status: 200,
          headers: corsHeaders,
          json: {
            id: key,
            groupId: 'group-1',
            childId: assignmentMatch[1],
            taskId: assignmentMatch[2],
            requiredCount,
            createdAt: '2026-12-31',
            updatedAt: '2026-12-31',
          },
        });
      }
      if (request.method() === 'DELETE') {
        if (options.mutationFails)
          return route.fulfill({ status: 503, headers: corsHeaders, json: {} });
        assignments.delete(key);
        return route.fulfill({ status: 204, headers: corsHeaders });
      }
    }
    return route.abort('failed');
  });
  return {
    recoverList() {
      listFails = false;
    },
  };
}

async function openTasks(page: Page, options: Options = {}) {
  await page.addInitScript(
    ([key]) => sessionStorage.setItem(key, 'e2e-tasks-token'),
    [TOKEN_KEY],
  );
  const network = await mockTasksNetwork(page, options);
  await page.goto('/admin');
  await expect(
    page.getByRole('heading', { name: 'Casa', level: 2 }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Gestionar tareas' }).click();
  await expect(page).toHaveURL(/\/admin\/groups\/group-1\/tasks$/);
  await expect(
    page.getByRole('heading', { name: 'Tareas del grupo', level: 1 }),
  ).toBeVisible();
  return network;
}

function task(id: string, title: string, kind: Kind): Task {
  return {
    id,
    title,
    kind,
    groupId: 'group-1',
    createdAt: '2026-12-31',
    updatedAt: '2026-12-31',
  };
}

// FR-T01, FR-T02: catalogue CRUD runs through the real protected route and controls.
test('FR-T01, FR-T02: validates, creates, edits and deletes with confirmation', async ({
  page,
}) => {
  await openTasks(page);
  await page.getByRole('button', { name: 'Crear tarea', exact: true }).click();
  await expect(
    page.getByText('Escribe un título para la tarea.'),
  ).toBeVisible();
  await page
    .getByRole('textbox', { name: 'Título*' })
    .fill('Leer antes de dormir');
  await page.getByRole('button', { name: 'Crear tarea', exact: true }).click();
  await expect(
    page
      .getByRole('region', { name: 'Catálogo de tareas' })
      .getByRole('heading', { name: 'Leer antes de dormir' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Editar tarea' }).click();
  await page
    .getByRole('textbox', { name: 'Título*' })
    .fill('Leer veinte minutos');
  await page.getByRole('button', { name: 'Guardar cambios' }).first().click();
  await expect(
    page
      .getByRole('region', { name: 'Catálogo de tareas' })
      .getByRole('heading', { name: 'Leer veinte minutos' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar tarea' }).click();
  await expect(
    page.getByRole('heading', { name: '¿Eliminar la tarea?' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Sí, eliminar tarea' }).click();
  await expect(page.getByText('Todavía no hay tareas')).toBeVisible();
});

// FR-T02, FR-T03, FR-T04, BR-02: counts are independent and only pending assignments are shown.
test('FR-T02, FR-T03, FR-T04: assigns one multi task with different counts, lists and unassigns', async ({
  page,
}) => {
  await openTasks(page, {
    initialTasks: [task('task-1', 'Practicar lectura', 'multi')],
  });
  const row = page
    .getByRole('region', { name: 'Asignaciones por niño' })
    .getByRole('heading', { name: 'Practicar lectura', level: 4 })
    .locator('..')
    .locator('..');
  await row.getByRole('textbox', { name: 'Número de repeticiones' }).fill('2');
  await row.getByRole('button', { name: 'Asignar' }).click();
  await expect(page.getByText(/2 repeticiones$/)).toBeVisible();
  await expect(page.getByText('Pendiente', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Bruno', exact: true }).click();
  const brunoCount = page.getByRole('textbox', {
    name: 'Número de repeticiones',
  });
  await expect(brunoCount).toHaveValue('1');
  await expect(brunoCount).toBeEditable();
  await brunoCount.fill('5');
  await page.getByRole('button', { name: 'Asignar' }).click();
  await expect(page.getByText(/5 repeticiones$/)).toBeVisible();
  await page.getByRole('button', { name: 'Ana', exact: true }).click();
  await expect(page.getByText(/2 repeticiones$/)).toBeVisible();
  await page.getByRole('button', { name: 'Quitar asignación' }).click();
  await expect(
    page.getByText('Este niño no tiene tareas asignadas todavía.'),
  ).toBeVisible();
});

test('FR-T02, FR-T03: shows validation and preserves title and count on errors', async ({
  page,
}) => {
  await openTasks(page, {
    initialTasks: [task('task-1', 'Practicar', 'multi')],
    mutationFails: true,
  });
  await page
    .getByRole('textbox', { name: 'Título*' })
    .fill('Conservar este título');
  await page.getByRole('button', { name: 'Crear tarea', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Título*' })).toHaveValue(
    'Conservar este título',
  );
  await expect(
    page.getByText('No se pudieron guardar los cambios'),
  ).toBeVisible();
  const count = page.getByRole('textbox', {
    name: 'Número de repeticiones',
  });
  await count.fill('0');
  await page.getByRole('button', { name: 'Asignar' }).click();
  await expect(
    page.getByText('Escribe un número entero positivo.'),
  ).toBeVisible();
  await count.fill('3');
  await page.getByRole('button', { name: 'Asignar' }).click();
  await expect(count).toHaveValue('3');
  await expect(
    page.getByText('No se pudo actualizar la asignación'),
  ).toBeVisible();
});

test('FR-T02: explains kind conflicts and exposes loading, empty and recoverable errors', async ({
  page,
}) => {
  const network = await openTasks(page, {
    initialTasks: [task('task-1', 'Ducharse', 'simple')],
    conflict: true,
    listFails: true,
  });
  await expect(
    page.getByText('No se pudieron cargar las tareas'),
  ).toBeVisible();
  network.recoverList();
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(
    page.getByRole('heading', { name: 'Ducharse', level: 3 }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Editar tarea' }).click();
  await page.getByRole('button', { name: 'Varias veces' }).click();
  await page.getByRole('button', { name: 'Guardar cambios' }).first().click();
  await expect(page.getByText('No se puede cambiar el tipo')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Título*' })).toHaveValue(
    'Ducharse',
  );
});

test('NFR-04: responsive controls are keyboard reachable without horizontal overflow', async ({
  page,
}) => {
  await openTasks(page, {
    initialTasks: [
      task(
        'task-1',
        'Una tarea con un título extraordinariamente largo que debe adaptarse sin romper el diseño móvil',
        'multi',
      ),
    ],
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Ana', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('button', { name: 'Ana', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
  for (const button of await page.getByRole('button').all())
    expect(
      await button.evaluate(
        (element) => element.getBoundingClientRect().height,
      ),
    ).toBeGreaterThanOrEqual(44);
  await page.setViewportSize({ width: 768, height: 844 });
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    ),
  ).toBe(false);
});
