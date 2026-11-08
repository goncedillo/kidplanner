import { Button, Card } from '@heroui/react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">{t('home.title')}</h1>
        <p className="text-muted">{t('home.subtitle')}</p>
      </header>
      <Card>
        <Card.Content className="flex flex-col gap-3">
          <Button variant="primary" onPress={() => navigate('/admin')}>
            {t('home.adminCta')}
          </Button>
          <Button variant="secondary" onPress={() => navigate('/kid')}>
            {t('home.kidCta')}
          </Button>
        </Card.Content>
      </Card>
    </main>
  );
}

export default HomePage;
