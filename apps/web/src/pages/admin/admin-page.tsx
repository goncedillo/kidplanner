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
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { signOut } from '../../features/auth/auth-client';
import {
  createGroup,
  listGroups,
  type Group,
} from '../../features/groups/groups-client';

export function AdminPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<'required' | 'tooLong' | null>(
    null,
  );
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(false);
  const [createdName, setCreatedName] = useState('');

  const loadGroups = useCallback(async () => {
    setLoading(true);
    setListError(false);
    try {
      setGroups(await listGroups());
    } catch {
      setListError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // FR-G02 scenario 1b: load only the current admin's memberships.
    queueMicrotask(() => void loadGroups());
  }, [loadGroups]);

  const openModal = () => {
    setNameError(null);
    setCreateError(false);
    setModalOpen(true);
  };

  // FR-G02, FR-G03, BR-04: create a named group while the server owns its code and period.
  const submit = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError('required');
      return;
    }
    if (trimmedName.length > 80) {
      setNameError('tooLong');
      return;
    }
    setNameError(null);
    setCreateError(false);
    setCreating(true);
    try {
      const created = await createGroup(trimmedName);
      await loadGroups();
      setCreatedName(created.name);
      setName('');
      setModalOpen(false);
    } catch {
      // The typed name stays in state after a failed request.
      setCreateError(true);
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-5 md:p-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold">{t('groups.title')}</h1>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="primary" onPress={openModal} className="min-h-11">
              {t('groups.createAction')}
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onPress={() => {
                void signOut().then(() =>
                  navigate('/admin/sign-in', { replace: true }),
                );
              }}
            >
              {t('auth.signOut')}
            </Button>
          </div>
        </header>

        {createdName && (
          <Alert status="success" className="min-w-0">
            <Alert.Content className="min-w-0">
              <Alert.Title>{t('groups.createSuccessTitle')}</Alert.Title>
              <Alert.Description className="min-w-0 wrap-anywhere">
                {t('groups.createSuccessDescription', { name: createdName })}
              </Alert.Description>
            </Alert.Content>
          </Alert>
        )}

        {loading ? (
          <section
            aria-busy="true"
            aria-label={t('groups.loadingLabel')}
            className="grid gap-4 md:grid-cols-2"
          >
            {[0, 1].map((item) => (
              <Card key={item} className="shadow-surface">
                <Card.Content className="flex flex-col gap-4">
                  <Skeleton className="h-7 w-2/3" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-5 w-1/2" />
                </Card.Content>
              </Card>
            ))}
          </section>
        ) : listError ? (
          <Alert status="danger">
            <Alert.Content>
              <Alert.Title>{t('groups.requestErrorTitle')}</Alert.Title>
              <Alert.Description>
                {t('groups.requestErrorDescription')}
              </Alert.Description>
            </Alert.Content>
            <Button variant="outline" onPress={() => void loadGroups()}>
              {t('groups.retry')}
            </Button>
          </Alert>
        ) : groups.length === 0 ? (
          <Surface
            variant="secondary"
            className="flex flex-col gap-4 rounded-xl p-6"
          >
            <div>
              <h2 className="text-lg font-semibold">
                {t('groups.emptyTitle')}
              </h2>
              <p className="text-muted">{t('groups.emptyDescription')}</p>
            </div>
            <Button
              variant="primary"
              onPress={openModal}
              className="min-h-11 self-start"
            >
              {t('groups.createAction')}
            </Button>
          </Surface>
        ) : (
          <section
            aria-label={t('groups.listLabel')}
            className="grid gap-4 md:grid-cols-2"
          >
            {groups.map((group) => (
              <Card key={group.id} className="min-w-0 shadow-surface">
                <Card.Header className="min-w-0">
                  <Card.Title
                    className="min-w-0 wrap-anywhere"
                    render={(props) => <h2 {...props} />}
                  >
                    {group.name}
                  </Card.Title>
                </Card.Header>
                <Card.Content className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium">
                      {t('groups.codeLabel')}
                    </span>
                    <Surface
                      variant="secondary"
                      className="min-w-0 rounded-xl p-3 font-mono wrap-anywhere tabular-nums"
                    >
                      <span>{group.code}</span>
                    </Surface>
                    <span className="sr-only">
                      {t('groups.codeReadOnlyDescription')}
                    </span>
                  </div>
                  <p>
                    <span className="font-medium">
                      {t('groups.periodLabel')}:{' '}
                    </span>
                    {t(`groups.period.${group.periodType}`)}
                    <span className="block text-sm text-muted">
                      {t('groups.periodReadOnlyDescription')}
                    </span>
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Button
                      variant="primary"
                      className="min-h-11"
                      onPress={() =>
                        navigate(`/admin/groups/${group.id}/children`)
                      }
                    >
                      {t('groups.manageChildren')}
                    </Button>
                    <Button
                      variant="outline"
                      className="min-h-11"
                      onPress={() =>
                        navigate(`/admin/groups/${group.id}/tasks`)
                      }
                    >
                      {t('groups.manageTasks')}
                    </Button>
                  </div>
                </Card.Content>
              </Card>
            ))}
          </section>
        )}
      </div>

      <Modal isOpen={modalOpen} onOpenChange={setModalOpen}>
        <Modal.Backdrop>
          <Modal.Container placement="center">
            <Modal.Dialog>
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
              >
                <Modal.Header>
                  <Modal.Heading>{t('groups.createModalTitle')}</Modal.Heading>
                </Modal.Header>
                <Modal.Body className="flex flex-col gap-5">
                  <TextField
                    value={name}
                    onChange={(value) => {
                      setName(value);
                      setNameError(null);
                    }}
                    isRequired
                    isInvalid={nameError !== null}
                    fullWidth
                    className="min-h-11"
                  >
                    <Label>{t('groups.nameLabel')}</Label>
                    <Input
                      autoFocus
                      className="min-h-11"
                      placeholder={t('groups.namePlaceholder')}
                    />
                    {nameError && (
                      <FieldError>
                        {t(
                          nameError === 'required'
                            ? 'groups.nameRequired'
                            : 'groups.nameTooLong',
                        )}
                      </FieldError>
                    )}
                  </TextField>
                  <Surface variant="secondary" className="rounded-xl p-4">
                    <p className="font-medium">{t('groups.periodLabel')}</p>
                    <p>{t('groups.period.weekly')}</p>
                    <p className="text-sm text-muted">
                      {t('groups.periodReadOnlyDescription')}
                    </p>
                  </Surface>
                  {createError && (
                    <Alert status="danger">
                      <Alert.Content>
                        <Alert.Title>
                          {t('groups.createRequestErrorTitle')}
                        </Alert.Title>
                        <Alert.Description>
                          {t('groups.requestErrorDescription')}
                        </Alert.Description>
                      </Alert.Content>
                    </Alert>
                  )}
                </Modal.Body>
                <Modal.Footer>
                  <Button
                    type="button"
                    variant="ghost"
                    onPress={() => setModalOpen(false)}
                    className="min-h-11"
                  >
                    {t('groups.close')}
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    isPending={creating}
                    className="min-h-11"
                  >
                    {creating ? t('groups.creating') : t('groups.createSubmit')}
                  </Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </main>
  );
}

export default AdminPage;
