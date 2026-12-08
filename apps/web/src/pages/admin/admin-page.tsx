import { Button, Card } from '@heroui/react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { signOut } from '../../features/auth/auth-client';

export function AdminPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-4 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{t('admin.title')}</h1>
        <Button
          variant="outline"
          onPress={() => {
            void signOut().then(() =>
              navigate('/admin/sign-in', { replace: true }),
            );
          }}
        >
          {t('auth.signOut')}
        </Button>
      </div>
      <Card>
        <Card.Content>
          <p className="text-muted">{t('admin.placeholder')}</p>
        </Card.Content>
      </Card>
    </main>
  );
}

export default AdminPage;
