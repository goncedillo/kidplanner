import { readSessionToken } from '../auth/session-store';

const apiURL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

export type TaskKind = 'simple' | 'multi';

export interface Task {
  id: string;
  groupId: string;
  title: string;
  kind: TaskKind;
  createdAt: string;
  updatedAt: string;
}

export interface TaskInput {
  title: string;
  kind: TaskKind;
}

export interface TaskAssignment {
  id: string;
  groupId: string;
  taskId: string;
  childId: string;
  requiredCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChildTask {
  id: string;
  title: string;
  kind: TaskKind;
  requiredCount: number;
  status: 'pending';
}

export class TasksRequestError extends Error {
  constructor(readonly status: number) {
    super(`TASKS_${status}`);
  }
}

async function tasksFetch(
  groupId: string,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const token = readSessionToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(
    `${apiURL}/api/groups/${encodeURIComponent(groupId)}${path}`,
    {
      ...init,
      headers,
      credentials: 'omit',
      cache: 'no-store',
    },
  );
  if (!response.ok) throw new TasksRequestError(response.status);
  return response;
}

export async function listTasks(groupId: string): Promise<Task[]> {
  // FR-T01, FR-T02: catalogue access reuses the existing session token pattern.
  return (await tasksFetch(groupId, '/tasks')).json() as Promise<Task[]>;
}

export async function createTask(groupId: string, input: TaskInput) {
  return (
    await tasksFetch(groupId, '/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  ).json() as Promise<Task>;
}

export async function updateTask(
  groupId: string,
  taskId: string,
  input: TaskInput,
) {
  return (
    await tasksFetch(groupId, `/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  ).json() as Promise<Task>;
}

export async function deleteTask(groupId: string, taskId: string) {
  await tasksFetch(groupId, `/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
  });
}

export async function assignTask(
  groupId: string,
  childId: string,
  taskId: string,
  requiredCount: number,
): Promise<TaskAssignment> {
  // FR-T02, FR-T03, BR-02: simple is fixed at one; multi counts are per child.
  return (
    await tasksFetch(
      groupId,
      `/children/${encodeURIComponent(childId)}/tasks/${encodeURIComponent(taskId)}`,
      {
        method: 'PUT',
        body: JSON.stringify({ requiredCount }),
      },
    )
  ).json() as Promise<TaskAssignment>;
}

export async function unassignTask(
  groupId: string,
  childId: string,
  taskId: string,
) {
  await tasksFetch(
    groupId,
    `/children/${encodeURIComponent(childId)}/tasks/${encodeURIComponent(taskId)}`,
    { method: 'DELETE' },
  );
}

export async function listChildTasks(
  groupId: string,
  childId: string,
): Promise<ChildTask[]> {
  // FR-T04, D-53: API status is pending because periods do not exist in this slice.
  return (
    await tasksFetch(groupId, `/children/${encodeURIComponent(childId)}/tasks`)
  ).json() as Promise<ChildTask[]>;
}
