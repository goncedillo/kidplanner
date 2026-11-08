import { Card } from '@heroui/react';
import { useTranslation } from 'react-i18next';

export function AdminPage() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-bold">{t('admin.title')}</h1>
      <Card>
        <Card.Content>
          <p className="text-muted">{t('admin.placeholder')}</p>
        </Card.Content>
      </Card>
    </main>
  );
}

export default AdminPage;
