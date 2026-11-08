import { Button } from '@heroui/react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

export function NotFoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">{t('notFound.title')}</h1>
      <Button onPress={() => navigate('/')}>{t('notFound.back')}</Button>
    </main>
  );
}

export default NotFoundPage;
