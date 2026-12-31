import {
  Alert,
  Button,
  Card,
  FieldError,
  Input,
  Label,
  Skeleton,
  Surface,
  TextField,
} from '@heroui/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import {
  createChildren,
  listChildren,
  regenerateChildCode,
  updateChild,
  type ChildProfile,
  type ChildProfileInput,
  type CreatedChildProfile,
} from '../../features/children/children-client';

type NameError = 'required' | 'tooLong';
type EditErrors = Partial<
  Record<'name' | 'age' | 'amount' | 'currency', string>
>;

function validateName(name: string): NameError | null {
  if (!name.trim()) return 'required';
  if (name.trim().length > 80) return 'tooLong';
  return null;
}

export function GroupChildrenPage() {
  const { groupId = '' } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(false);
  const [names, setNames] = useState<string[]>(['']);
  const [nameErrors, setNameErrors] = useState<(NameError | null)[]>([null]);
  const creatingRef = useRef(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(false);
  // FR-C02, D-10: one-time codes never leave component memory or enter navigation state.
  const [revealedCodes, setRevealedCodes] = useState<CreatedChildProfile[]>([]);
  const [revealKind, setRevealKind] = useState<'created' | 'regenerated'>(
    'created',
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyErrorId, setCopyErrorId] = useState<string | null>(null);

  const loadChildren = useCallback(async () => {
    setLoading(true);
    setListError(false);
    try {
      setChildren(await listChildren(groupId));
    } catch {
      setListError(true);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    queueMicrotask(() => void loadChildren());
  }, [loadChildren]);

  const updateName = (index: number, value: string) => {
    setNames((current) =>
      current.map((name, i) => (i === index ? value : name)),
    );
    setNameErrors((current) =>
      current.map((error, i) => (i === index ? null : error)),
    );
  };

  const addName = () => {
    if (names.length >= 50) return;
    setNames((current) => [...current, '']);
    setNameErrors((current) => [...current, null]);
  };

  const removeName = (index: number) => {
    setNames((current) => current.filter((_, i) => i !== index));
    setNameErrors((current) => current.filter((_, i) => i !== index));
  };

  const submitNames = async () => {
    if (creatingRef.current) return;
    const errors = names.map(validateName);
    setNameErrors(errors);
    if (errors.some(Boolean)) return;
    creatingRef.current = true;
    setCreateError(false);
    setCreating(true);
    try {
      const created = await createChildren(
        groupId,
        names.map((name) => name.trim()),
      );
      setRevealedCodes(created);
      setRevealKind('created');
      setCopiedId(null);
      setCopyErrorId(null);
      setNames(['']);
      setNameErrors([null]);
      await loadChildren();
    } catch {
      // FR-C02, BR-05: an ambiguous failure may mean creation committed; never auto-retry.
      setCreateError(true);
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  };

  const showRegenerated = (child: CreatedChildProfile) => {
    // FR-C04, D-10: same one-time reveal; the previous reveal is replaced.
    setRevealedCodes([child]);
    setRevealKind('regenerated');
    setCopiedId(null);
    setCopyErrorId(null);
  };

  const copyCode = async (child: CreatedChildProfile) => {
    setCopiedId(null);
    setCopyErrorId(null);
    try {
      await navigator.clipboard.writeText(child.code);
      setCopiedId(child.id);
    } catch {
      setCopyErrorId(child.id);
    }
  };

  return (
    <main className="min-h-dvh overflow-x-hidden bg-background text-foreground">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-5 md:p-8">
        <header className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <Button
              variant="ghost"
              className="mb-2 min-h-11 -ml-3"
              onPress={() => navigate('/admin')}
            >
              {t('children.back')}
            </Button>
            <h1 className="text-2xl font-bold">{t('children.title')}</h1>
            <p className="mt-1 text-muted">{t('children.subtitle')}</p>
          </div>
        </header>

        {revealedCodes.length > 0 && (
          <Card className="min-w-0 border border-warning shadow-surface">
            <Card.Header className="min-w-0">
              <Card.Title render={(props) => <h2 {...props} />}>
                {t(
                  revealKind === 'created'
                    ? 'children.codesTitle'
                    : 'children.regeneratedTitle',
                )}
              </Card.Title>
              <Card.Description>
                {t('children.oneTimeWarning')}
              </Card.Description>
            </Card.Header>
            <Card.Content className="flex min-w-0 flex-col gap-4">
              {revealedCodes.map((child) => (
                <Surface
                  key={child.id}
                  variant="secondary"
                  className="flex min-w-0 flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-semibold wrap-anywhere">{child.name}</p>
                    <code className="block text-lg font-bold tracking-wider wrap-anywhere">
                      {child.code}
                    </code>
                    {copiedId === child.id && (
                      <p role="status" className="text-sm text-success">
                        {t('children.copySuccess')}
                      </p>
                    )}
                    {copyErrorId === child.id && (
                      <p role="alert" className="text-sm text-danger">
                        {t('children.copyError')}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    className="min-h-11 shrink-0"
                    onPress={() => void copyCode(child)}
                  >
                    {t('children.copyCode')}
                  </Button>
                </Surface>
              ))}
              <Button
                variant="primary"
                className="min-h-11 self-stretch sm:self-start"
                onPress={() => setRevealedCodes([])}
              >
                {t('children.dismissCodes')}
              </Button>
            </Card.Content>
          </Card>
        )}

        <section className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <Card className="min-w-0 shadow-surface">
            <Card.Header>
              <Card.Title render={(props) => <h2 {...props} />}>
                {t('children.addTitle')}
              </Card.Title>
              <Card.Description>
                {t('children.addDescription')}
              </Card.Description>
            </Card.Header>
            <Card.Content>
              <form
                noValidate
                className="flex flex-col gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submitNames();
                }}
              >
                {names.map((name, index) => (
                  <div key={index} className="flex min-w-0 items-end gap-2">
                    <TextField
                      value={name}
                      onChange={(value) => updateName(index, value)}
                      isRequired
                      isInvalid={nameErrors[index] !== null}
                      className="min-w-0 flex-1"
                      fullWidth
                    >
                      <Label>
                        {t('children.nameLabel', { count: index + 1 })}
                      </Label>
                      <Input
                        className="min-h-11 min-w-0"
                        placeholder={t('children.namePlaceholder')}
                        maxLength={80}
                      />
                      {nameErrors[index] && (
                        <FieldError>
                          {t(
                            `children.name${nameErrors[index] === 'required' ? 'Required' : 'TooLong'}`,
                          )}
                        </FieldError>
                      )}
                    </TextField>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 min-w-11 shrink-0 px-3"
                      isDisabled={names.length === 1}
                      aria-label={t('children.removeName', {
                        count: index + 1,
                      })}
                      onPress={() => removeName(index)}
                    >
                      ×
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 self-start"
                  isDisabled={names.length >= 50}
                  onPress={addName}
                >
                  {t('children.addName')}
                </Button>
                <p className="text-sm text-muted">
                  {t('children.batchLimit', { count: names.length })}
                </p>
                {createError && (
                  <Alert status="danger">
                    <Alert.Content>
                      <Alert.Title>
                        {t('children.createErrorTitle')}
                      </Alert.Title>
                      <Alert.Description>
                        {t('children.createErrorDescription')}
                      </Alert.Description>
                    </Alert.Content>
                  </Alert>
                )}
                <Button
                  type="submit"
                  variant="primary"
                  className="min-h-11"
                  isPending={creating}
                >
                  {creating ? t('children.creating') : t('children.create')}
                </Button>
              </form>
            </Card.Content>
          </Card>

          <section className="min-w-0" aria-label={t('children.listLabel')}>
            <h2 className="mb-4 text-xl font-bold">
              {t('children.listTitle')}
            </h2>
            {loading ? (
              <div
                aria-busy="true"
                aria-label={t('children.loading')}
                className="grid gap-4"
              >
                {[0, 1].map((item) => (
                  <Card key={item} className="shadow-surface">
                    <Card.Content className="flex flex-col gap-4">
                      <Skeleton className="h-7 w-2/3" />
                      <Skeleton className="h-28 w-full" />
                    </Card.Content>
                  </Card>
                ))}
              </div>
            ) : listError ? (
              <Alert status="danger">
                <Alert.Content>
                  <Alert.Title>{t('children.listErrorTitle')}</Alert.Title>
                  <Alert.Description>
                    {t('children.listErrorDescription')}
                  </Alert.Description>
                </Alert.Content>
                <Button
                  variant="outline"
                  className="min-h-11"
                  onPress={() => void loadChildren()}
                >
                  {t('children.retry')}
                </Button>
              </Alert>
            ) : children.length === 0 ? (
              <Surface variant="secondary" className="rounded-xl p-6">
                <h3 className="font-semibold">{t('children.emptyTitle')}</h3>
                <p className="text-muted">{t('children.emptyDescription')}</p>
              </Surface>
            ) : (
              <div className="grid gap-4">
                {children.map((child) => (
                  <ChildCard
                    key={child.id}
                    child={child}
                    groupId={groupId}
                    onUpdated={setChildren}
                    onRegenerated={showRegenerated}
                  />
                ))}
              </div>
            )}
          </section>
        </section>
      </div>
    </main>
  );
}

function ChildCard({
  child,
  groupId,
  onUpdated,
  onRegenerated,
}: {
  child: ChildProfile;
  groupId: string;
  onUpdated: React.Dispatch<React.SetStateAction<ChildProfile[]>>;
  onRegenerated: (child: CreatedChildProfile) => void;
}) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(child.name);
  const [age, setAge] = useState(child.age?.toString() ?? '');
  const [amount, setAmount] = useState(child.periodAmount ?? '');
  const [currency, setCurrency] = useState(child.currency ?? '');
  const [errors, setErrors] = useState<EditErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [confirmingRegen, setConfirmingRegen] = useState(false);
  const regeneratingRef = useRef(false);
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState(false);

  const regenerate = async () => {
    if (regeneratingRef.current) return;
    regeneratingRef.current = true;
    setRegenerating(true);
    setRegenError(false);
    try {
      const created = await regenerateChildCode(groupId, child.id);
      setConfirmingRegen(false);
      onRegenerated(created);
    } catch {
      // FR-C04: an ambiguous failure may have rotated the code; never auto-retry.
      setRegenError(true);
    } finally {
      regeneratingRef.current = false;
      setRegenerating(false);
    }
  };

  const submit = async () => {
    const nextErrors: EditErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) nextErrors.name = 'required';
    else if (trimmedName.length > 80) nextErrors.name = 'tooLong';
    if (age && (!/^\d+$/.test(age) || Number(age) > 150))
      nextErrors.age = 'invalid';
    if (amount && !/^\d+(\.\d{1,2})?$/.test(amount))
      nextErrors.amount = 'invalid';
    if ((amount && !currency) || (!amount && currency)) {
      nextErrors.currency = 'paired';
      if (currency && !amount) nextErrors.amount = 'paired';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const input: ChildProfileInput = {
      name: trimmedName,
      age: age ? Number(age) : null,
      periodAmount: amount || null,
      currency: currency ? (currency as 'money' | 'coins') : null,
    };
    setSaving(true);
    setSaveError(false);
    try {
      const updated = await updateChild(groupId, child.id, input);
      onUpdated((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditing(false);
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="min-w-0 shadow-surface">
      <Card.Header className="min-w-0">
        <Card.Title
          className="min-w-0 wrap-anywhere"
          render={(props) => <h3 {...props} />}
        >
          {child.name}
        </Card.Title>
        {!editing && (
          <Button
            variant="outline"
            className="min-h-11"
            onPress={() => setEditing(true)}
          >
            {t('children.edit')}
          </Button>
        )}
      </Card.Header>
      <Card.Content>
        {editing ? (
          <form
            noValidate
            className="flex min-w-0 flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <TextField
              value={name}
              onChange={setName}
              isRequired
              isInvalid={Boolean(errors.name)}
              fullWidth
            >
              <Label>{t('children.editNameLabel')}</Label>
              <Input className="min-h-11" maxLength={80} />
              {errors.name && (
                <FieldError>
                  {t(
                    errors.name === 'required'
                      ? 'children.nameRequired'
                      : 'children.nameTooLong',
                  )}
                </FieldError>
              )}
            </TextField>
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <TextField
                value={age}
                onChange={setAge}
                isInvalid={Boolean(errors.age)}
                fullWidth
              >
                <Label>{t('children.ageLabel')}</Label>
                <Input className="min-h-11" inputMode="numeric" />
                {errors.age && (
                  <FieldError>{t('children.ageInvalid')}</FieldError>
                )}
              </TextField>
              <TextField
                value={amount}
                onChange={setAmount}
                isInvalid={Boolean(errors.amount)}
                fullWidth
              >
                <Label>{t('children.amountLabel')}</Label>
                <Input className="min-h-11" inputMode="decimal" />
                {errors.amount && (
                  <FieldError>
                    {t(
                      errors.amount === 'paired'
                        ? 'children.amountCurrencyRequired'
                        : 'children.amountInvalid',
                    )}
                  </FieldError>
                )}
              </TextField>
            </div>
            <fieldset className="flex min-w-0 flex-col gap-2">
              <legend className="text-sm font-medium">
                {t('children.currencyLabel')}
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {(['money', 'coins'] as const).map((option) => (
                  <Button
                    key={option}
                    type="button"
                    variant={currency === option ? 'primary' : 'outline'}
                    className="min-h-11"
                    aria-pressed={currency === option}
                    onPress={() => setCurrency(option)}
                  >
                    {t(`children.currency.${option}`)}
                  </Button>
                ))}
              </div>
              <Button
                type="button"
                variant="ghost"
                className="min-h-11 self-start"
                onPress={() => {
                  setCurrency('');
                  setAmount('');
                }}
              >
                {t('children.unconfigureAmount')}
              </Button>
              {errors.currency && (
                <p className="text-sm text-danger">
                  {t('children.currencyRequired')}
                </p>
              )}
            </fieldset>
            {saveError && (
              <Alert status="danger">
                <Alert.Content>
                  <Alert.Title>{t('children.saveErrorTitle')}</Alert.Title>
                  <Alert.Description>
                    {t('children.saveErrorDescription')}
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="ghost"
                className="min-h-11"
                onPress={() => {
                  setName(child.name);
                  setAge(child.age?.toString() ?? '');
                  setAmount(child.periodAmount ?? '');
                  setCurrency(child.currency ?? '');
                  setEditing(false);
                  setErrors({});
                  setSaveError(false);
                }}
              >
                {t('children.cancel')}
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="min-h-11"
                isPending={saving}
              >
                {saving ? t('children.saving') : t('children.save')}
              </Button>
            </div>
          </form>
        ) : (
          <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted">{t('children.ageLabel')}</dt>
              <dd>
                {child.age === null ? t('children.unconfigured') : child.age}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-sm text-muted">
                {t('children.amountLabel')}
              </dt>
              <dd className="wrap-anywhere">
                {child.periodAmount === null || child.currency === null
                  ? t('children.unconfigured')
                  : `${child.periodAmount} ${t(`children.currencyShort.${child.currency}`)}`}
              </dd>
            </div>
          </dl>
        )}
        {!editing && (
          <div className="mt-4 flex min-w-0 flex-col gap-3">
            {confirmingRegen ? (
              <Alert status="warning">
                <Alert.Content>
                  <Alert.Title>{t('children.regenConfirmTitle')}</Alert.Title>
                  <Alert.Description>
                    {t('children.regenConfirmDescription', {
                      name: child.name,
                    })}
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            ) : null}
            {regenError && (
              <Alert status="danger">
                <Alert.Content>
                  <Alert.Title>{t('children.regenErrorTitle')}</Alert.Title>
                  <Alert.Description>
                    {t('children.regenErrorDescription')}
                  </Alert.Description>
                </Alert.Content>
              </Alert>
            )}
            {confirmingRegen ? (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="danger"
                  className="min-h-11"
                  isPending={regenerating}
                  onPress={() => void regenerate()}
                >
                  {regenerating
                    ? t('children.regenerating')
                    : t('children.regenConfirm')}
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-11"
                  isDisabled={regenerating}
                  onPress={() => {
                    setConfirmingRegen(false);
                    setRegenError(false);
                  }}
                >
                  {t('children.cancel')}
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                className="min-h-11 self-start"
                aria-label={t('children.regenAria', { name: child.name })}
                onPress={() => setConfirmingRegen(true)}
              >
                {t('children.regenerate')}
              </Button>
            )}
          </div>
        )}
      </Card.Content>
    </Card>
  );
}

export default GroupChildrenPage;
