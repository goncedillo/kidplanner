import {
  Alert,
  Button,
  Card,
  FieldError,
  Input,
  Label,
  Modal,
  Skeleton,
  Surface,
  TextField,
} from '@heroui/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import {
  listChildren,
  type ChildProfile,
} from '../../features/children/children-client';
import {
  assignTask,
  createTask,
  deleteTask,
  listChildTasks,
  listTasks,
  TasksRequestError,
  unassignTask,
  updateTask,
  type ChildTask,
  type Task,
  type TaskKind,
} from '../../features/tasks/tasks-client';

type FormErrors = { title?: 'required' | 'tooLong'; count?: 'invalid' };

function validateTitle(title: string): FormErrors['title'] {
  if (!title.trim()) return 'required';
  if (title.trim().length > 120) return 'tooLong';
  return undefined;
}

export function GroupTasksPage() {
  const { groupId = '' } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [childTasks, setChildTasks] = useState<ChildTask[]>([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(false);
  const [childTasksLoading, setChildTasksLoading] = useState(false);
  const [childTasksError, setChildTasksError] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<TaskKind>('simple');
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<'generic' | 'conflict' | null>(
    null,
  );
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  const [mutationError, setMutationError] = useState(false);
  const selectedChildIdRef = useRef(selectedChildId);

  useEffect(() => {
    selectedChildIdRef.current = selectedChildId;
  }, [selectedChildId]);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setListError(false);
    try {
      const [nextChildren, nextTasks] = await Promise.all([
        listChildren(groupId),
        listTasks(groupId),
      ]);
      setChildren(nextChildren);
      setTasks(nextTasks);
      setSelectedChildId((current) =>
        nextChildren.some((child) => child.id === current)
          ? current
          : (nextChildren[0]?.id ?? ''),
      );
    } catch {
      setListError(true);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  const loadChildTasks = useCallback(
    async (showLoading = true) => {
      const childId = selectedChildId;
      if (!childId) {
        setChildTasks([]);
        return;
      }
      if (showLoading) {
        setChildTasksLoading(true);
        setChildTasksError(false);
        setChildTasks([]);
      }
      try {
        const nextChildTasks = await listChildTasks(groupId, childId);
        // FR-T04: only publish the selected child's response.
        if (selectedChildIdRef.current === childId)
          setChildTasks(nextChildTasks);
      } catch {
        if (selectedChildIdRef.current === childId) setChildTasksError(true);
      } finally {
        if (showLoading && selectedChildIdRef.current === childId) {
          setChildTasksLoading(false);
        }
      }
    },
    [groupId, selectedChildId],
  );

  useEffect(() => {
    queueMicrotask(() => void loadPage());
  }, [loadPage]);

  useEffect(() => {
    queueMicrotask(() => void loadChildTasks());
  }, [loadChildTasks]);

  const resetForm = () => {
    setTitle('');
    setKind('simple');
    setFormErrors({});
    setSaveError(null);
    setEditingTask(null);
  };

  const submitTask = async () => {
    const titleError = validateTitle(title);
    setFormErrors({ title: titleError });
    if (titleError) return;
    setSaving(true);
    setSaveError(null);
    try {
      const input = { title: title.trim(), kind };
      if (editingTask) await updateTask(groupId, editingTask.id, input);
      else await createTask(groupId, input);
      await loadPage();
      resetForm();
    } catch (error) {
      setSaveError(
        error instanceof TasksRequestError && error.status === 409
          ? 'conflict'
          : 'generic',
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(false);
    try {
      await deleteTask(groupId, deleteTarget.id);
      await Promise.all([loadPage(), loadChildTasks()]);
      setDeleteTarget(null);
      if (editingTask?.id === deleteTarget.id) resetForm();
    } catch {
      setDeleteError(true);
    } finally {
      setDeleting(false);
    }
  };

  const assignmentsByTask = new Map(
    childTasks.map((assignment) => [assignment.id, assignment]),
  );

  const mutateAssignment = async (
    task: Task,
    requiredCount: number,
    operation: 'assign' | 'unassign',
  ) => {
    setMutationError(false);
    try {
      if (operation === 'unassign') {
        await unassignTask(groupId, selectedChildId, task.id);
      } else {
        await assignTask(groupId, selectedChildId, task.id, requiredCount);
      }
      await Promise.all([loadPage(), loadChildTasks(false)]);
    } catch {
      setMutationError(true);
    }
  };

  return (
    <main className="min-h-dvh overflow-x-hidden bg-background text-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 p-5 md:p-8">
        <header className="min-w-0">
          <Button
            variant="ghost"
            className="mb-2 min-h-11 -ml-3"
            onPress={() => navigate('/admin')}
          >
            {t('tasks.back')}
          </Button>
          <h1 className="text-2xl font-bold">{t('tasks.title')}</h1>
          <p className="mt-1 text-muted">{t('tasks.subtitle')}</p>
        </header>

        {loading ? (
          <section
            aria-busy="true"
            aria-label={t('tasks.loading')}
            className="grid gap-4 lg:grid-cols-2"
          >
            {[0, 1, 2, 3].map((item) => (
              <Card key={item}>
                <Card.Content>
                  <Skeleton className="h-24 w-full" />
                </Card.Content>
              </Card>
            ))}
          </section>
        ) : listError ? (
          <Alert status="danger">
            <Alert.Content>
              <Alert.Title>{t('tasks.loadErrorTitle')}</Alert.Title>
              <Alert.Description>
                {t('tasks.loadErrorDescription')}
              </Alert.Description>
            </Alert.Content>
            <Button
              variant="outline"
              className="min-h-11"
              onPress={() => void loadPage()}
            >
              {t('tasks.retry')}
            </Button>
          </Alert>
        ) : (
          <>
            <section className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <Card className="min-w-0 shadow-surface">
                <Card.Header>
                  <Card.Title render={(props) => <h2 {...props} />}>
                    {editingTask
                      ? t('tasks.editTitle')
                      : t('tasks.createTitle')}
                  </Card.Title>
                </Card.Header>
                <Card.Content>
                  <form
                    noValidate
                    className="flex min-w-0 flex-col gap-4"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void submitTask();
                    }}
                  >
                    <TextField
                      value={title}
                      onChange={setTitle}
                      isRequired
                      isInvalid={Boolean(formErrors.title)}
                      fullWidth
                    >
                      <Label>{t('tasks.nameLabel')}</Label>
                      <Input
                        className="min-h-11"
                        maxLength={120}
                        placeholder={t('tasks.namePlaceholder')}
                      />
                      {formErrors.title && (
                        <FieldError>
                          {t(
                            formErrors.title === 'required'
                              ? 'tasks.nameRequired'
                              : 'tasks.nameTooLong',
                          )}
                        </FieldError>
                      )}
                    </TextField>
                    <fieldset className="min-w-0">
                      <legend className="mb-2 text-sm font-medium">
                        {t('tasks.kindLabel')}
                      </legend>
                      <div className="grid grid-cols-2 gap-2">
                        {(['simple', 'multi'] as const).map((option) => (
                          <Button
                            key={option}
                            type="button"
                            variant={kind === option ? 'primary' : 'outline'}
                            className="min-h-11"
                            aria-pressed={kind === option}
                            onPress={() => setKind(option)}
                          >
                            {t(`tasks.kind.${option}`)}
                          </Button>
                        ))}
                      </div>
                    </fieldset>
                    {saveError && (
                      <Alert status="danger">
                        <Alert.Content>
                          <Alert.Title>
                            {t(
                              saveError === 'conflict'
                                ? 'tasks.conflictTitle'
                                : 'tasks.saveErrorTitle',
                            )}
                          </Alert.Title>
                          <Alert.Description>
                            {t(
                              saveError === 'conflict'
                                ? 'tasks.conflictDescription'
                                : 'tasks.saveErrorDescription',
                            )}
                          </Alert.Description>
                        </Alert.Content>
                      </Alert>
                    )}
                    <div className="flex flex-col gap-2 sm:flex-row">
                      {editingTask && (
                        <Button
                          type="button"
                          variant="ghost"
                          className="min-h-11"
                          onPress={resetForm}
                        >
                          {t('tasks.cancel')}
                        </Button>
                      )}
                      <Button
                        type="submit"
                        variant="primary"
                        className="min-h-11"
                        isPending={saving}
                      >
                        {t(editingTask ? 'tasks.save' : 'tasks.create')}
                      </Button>
                    </div>
                  </form>
                </Card.Content>
              </Card>

              <section
                className="min-w-0"
                aria-label={t('tasks.catalogueLabel')}
              >
                <h2 className="mb-4 text-xl font-bold">
                  {t('tasks.catalogueTitle')}
                </h2>
                {tasks.length === 0 ? (
                  <Surface variant="secondary" className="rounded-xl p-6">
                    <h3 className="font-semibold">
                      {t('tasks.emptyCatalogueTitle')}
                    </h3>
                    <p className="text-muted">
                      {t('tasks.emptyCatalogueDescription')}
                    </p>
                  </Surface>
                ) : (
                  <div className="grid gap-3">
                    {tasks.map((task) => (
                      <Card key={task.id} className="min-w-0 shadow-surface">
                        <Card.Content className="flex min-w-0 flex-col gap-3">
                          <div className="min-w-0">
                            <h3 className="font-semibold wrap-anywhere">
                              {task.title}
                            </h3>
                            <p className="text-sm text-muted">
                              {t(`tasks.kind.${task.kind}`)}
                            </p>
                          </div>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <Button
                              variant="outline"
                              className="min-h-11"
                              onPress={() => {
                                setEditingTask(task);
                                setTitle(task.title);
                                setKind(task.kind);
                                setFormErrors({});
                                setSaveError(null);
                              }}
                            >
                              {t('tasks.edit')}
                            </Button>
                            <Button
                              variant="danger"
                              className="min-h-11"
                              onPress={() => {
                                setDeleteTarget(task);
                                setDeleteError(false);
                              }}
                            >
                              {t('tasks.delete')}
                            </Button>
                          </div>
                        </Card.Content>
                      </Card>
                    ))}
                  </div>
                )}
              </section>
            </section>

            <section
              className="min-w-0 border-t border-divider pt-6"
              aria-label={t('tasks.assignmentsLabel')}
            >
              <div className="mb-4">
                <h2 className="text-xl font-bold">
                  {t('tasks.assignmentsTitle')}
                </h2>
                <p className="text-muted">
                  {t('tasks.assignmentsDescription')}
                </p>
              </div>
              {children.length === 0 ? (
                <Surface variant="secondary" className="rounded-xl p-6">
                  <h3 className="font-semibold">
                    {t('tasks.noChildrenTitle')}
                  </h3>
                  <p className="text-muted">
                    {t('tasks.noChildrenDescription')}
                  </p>
                </Surface>
              ) : (
                <div className="grid min-w-0 gap-6 lg:grid-cols-2">
                  <div className="min-w-0">
                    <p
                      id="child-selector-label"
                      className="mb-2 text-sm font-medium"
                    >
                      {t('tasks.childLabel')}
                    </p>
                    <div
                      role="group"
                      aria-labelledby="child-selector-label"
                      className="grid gap-2 sm:grid-cols-2"
                    >
                      {children.map((child) => (
                        <Button
                          key={child.id}
                          variant={
                            selectedChildId === child.id ? 'primary' : 'outline'
                          }
                          className="min-h-11 min-w-0 wrap-anywhere"
                          aria-pressed={selectedChildId === child.id}
                          onPress={() => setSelectedChildId(child.id)}
                        >
                          {child.name}
                        </Button>
                      ))}
                    </div>
                    {tasks.length > 0 && (
                      <div className="mt-5 grid gap-3">
                        {tasks.map((task) => (
                          <AssignmentRow
                            key={`${selectedChildId}-${task.id}-${assignmentsByTask.get(task.id)?.requiredCount ?? 'none'}`}
                            task={task}
                            assignment={assignmentsByTask.get(task.id)}
                            pending={childTasksLoading}
                            onMutate={mutateAssignment}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="mb-3 text-lg font-semibold">
                      {t('tasks.pendingTitle')}
                    </h3>
                    {childTasksLoading ? (
                      <div
                        aria-busy="true"
                        aria-label={t('tasks.pendingLoading')}
                      >
                        <Skeleton className="h-28 w-full" />
                      </div>
                    ) : childTasksError ? (
                      <Alert status="danger">
                        <Alert.Content>
                          <Alert.Title>
                            {t('tasks.pendingErrorTitle')}
                          </Alert.Title>
                          <Alert.Description>
                            {t('tasks.pendingErrorDescription')}
                          </Alert.Description>
                        </Alert.Content>
                        <Button
                          variant="outline"
                          className="min-h-11"
                          onPress={() => void loadChildTasks()}
                        >
                          {t('tasks.retry')}
                        </Button>
                      </Alert>
                    ) : childTasks.length === 0 ? (
                      <Surface variant="secondary" className="rounded-xl p-6">
                        <p>{t('tasks.pendingEmpty')}</p>
                      </Surface>
                    ) : (
                      <ul className="grid gap-3">
                        {childTasks
                          .filter((item) => item.status === 'pending')
                          .map((item) => (
                            <li key={item.id}>
                              <Card className="min-w-0">
                                <Card.Content>
                                  <h4 className="font-semibold wrap-anywhere">
                                    {item.title}
                                  </h4>
                                  <p className="text-sm text-muted">
                                    {t(`tasks.kind.${item.kind}`)} ·{' '}
                                    {t(
                                      item.requiredCount === 1
                                        ? 'tasks.countOne'
                                        : 'tasks.countMany',
                                      { count: item.requiredCount },
                                    )}
                                  </p>
                                  <span className="mt-2 inline-block rounded-full bg-warning-soft px-3 py-1 text-sm text-warning">
                                    {t('tasks.status.pending')}
                                  </span>
                                </Card.Content>
                              </Card>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
              {mutationError && (
                <Alert status="danger" className="mt-4">
                  <Alert.Content>
                    <Alert.Title>{t('tasks.assignmentErrorTitle')}</Alert.Title>
                    <Alert.Description>
                      {t('tasks.assignmentErrorDescription')}
                    </Alert.Description>
                  </Alert.Content>
                </Alert>
              )}
            </section>
          </>
        )}
      </div>

      <Modal
        isOpen={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <Modal.Backdrop>
          <Modal.Container placement="center">
            <Modal.Dialog>
              <Modal.Header>
                <Modal.Heading>{t('tasks.deleteTitle')}</Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                <p>
                  {t('tasks.deleteDescription', { title: deleteTarget?.title })}
                </p>
                {deleteError && (
                  <Alert status="danger" className="mt-4">
                    <Alert.Content>
                      <Alert.Title>{t('tasks.deleteErrorTitle')}</Alert.Title>
                      <Alert.Description>
                        {t('tasks.saveErrorDescription')}
                      </Alert.Description>
                    </Alert.Content>
                  </Alert>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button
                  variant="ghost"
                  className="min-h-11"
                  isDisabled={deleting}
                  onPress={() => setDeleteTarget(null)}
                >
                  {t('tasks.cancel')}
                </Button>
                <Button
                  variant="danger"
                  className="min-h-11"
                  isPending={deleting}
                  onPress={() => void confirmDelete()}
                >
                  {t('tasks.confirmDelete')}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </main>
  );
}

function AssignmentRow({
  task,
  assignment,
  pending,
  onMutate,
}: {
  task: Task;
  assignment?: ChildTask;
  pending: boolean;
  onMutate: (
    task: Task,
    count: number,
    operation: 'assign' | 'unassign',
  ) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [count, setCount] = useState(
    assignment?.requiredCount.toString() ?? '1',
  );
  const [countError, setCountError] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    // FR-T03: multi-task repetition counts are plain positive integers.
    if (task.kind === 'multi' && !/^\d+$/.test(count)) {
      setCountError(true);
      return;
    }
    const value = task.kind === 'simple' ? 1 : Number(count);
    if (!Number.isInteger(value) || value <= 0 || value > 2_147_483_647) {
      setCountError(true);
      return;
    }
    setCountError(false);
    setSaving(true);
    try {
      await onMutate(task, value, 'assign');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="min-w-0">
      <Card.Content className="flex min-w-0 flex-col gap-3">
        <div className="min-w-0">
          <h4 className="font-semibold wrap-anywhere">{task.title}</h4>
          <p className="text-sm text-muted">{t(`tasks.kind.${task.kind}`)}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end">
          {task.kind === 'multi' && (
            <TextField
              value={count}
              onChange={setCount}
              isInvalid={countError}
              className="min-w-0 flex-1"
              fullWidth
            >
              <Label>{t('tasks.requiredCountLabel')}</Label>
              <Input className="min-h-11" inputMode="numeric" />
              {countError && <FieldError>{t('tasks.countInvalid')}</FieldError>}
            </TextField>
          )}
          <Button
            variant={assignment ? 'outline' : 'primary'}
            className="min-h-11"
            isPending={saving || pending}
            onPress={() => void submit()}
          >
            {t(assignment ? 'tasks.updateAssignment' : 'tasks.assign')}
          </Button>
          {assignment && (
            <Button
              variant="ghost"
              className="min-h-11"
              isDisabled={saving || pending}
              onPress={() => {
                setSaving(true);
                void onMutate(task, 1, 'unassign').finally(() =>
                  setSaving(false),
                );
              }}
            >
              {t('tasks.unassign')}
            </Button>
          )}
        </div>
      </Card.Content>
    </Card>
  );
}

export default GroupTasksPage;
