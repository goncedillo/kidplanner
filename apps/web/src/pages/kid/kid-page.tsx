import { Card } from '@heroui/react';
import { useTranslation } from 'react-i18next';

export function KidPage() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-6">
      <h1 className="text-2xl font-bold">{t('kid.title')}</h1>
      <Card>
        <Card.Content>
          <p className="text-muted">{t('kid.placeholder')}</p>
        </Card.Content>
      </Card>
    </main>
  );
}

export default KidPage;
