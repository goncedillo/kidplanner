import {
  Button,
  Card,
  FieldError,
  Input,
  InputOTP,
  Label,
  TextField,
} from '@heroui/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  requestEmailOtp,
  signInWithEmail,
  signInWithGoogle,
} from '../../features/auth/auth-client';
import { mountGoogleButton } from '../../features/auth/google-identity';

export function SignInPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const googleContainer = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const finish = useCallback(
    async (operation: () => Promise<void>) => {
      setPending(true);
      setError('');
      try {
        await operation();
        navigate('/admin', { replace: true });
      } catch {
        setError(
          t(step === 'otp' ? 'auth.errorInvalidOtp' : 'auth.errorGeneric'),
        );
      } finally {
        setPending(false);
      }
    },
    [navigate, step, t],
  );

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!googleContainer.current || !clientId) return;
    return mountGoogleButton(googleContainer.current, clientId, (token) => {
      void finish(() => signInWithGoogle(token));
    });
  }, [finish]);

  const requestCode = async () => {
    setPending(true);
    setError('');
    try {
      await requestEmailOtp(email.trim().toLowerCase());
      setStep('otp');
    } catch {
      setError(t('auth.errorGeneric'));
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-5 text-foreground">
      <Card className="w-full max-w-md shadow-surface">
        <Card.Header className="items-center text-center">
          <Card.Title className="text-2xl">{t('auth.title')}</Card.Title>
          <Card.Description>{t('auth.subtitle')}</Card.Description>
        </Card.Header>
        <Card.Content className="flex flex-col gap-5">
          <div
            className="flex gap-2 rounded-xl bg-surface-secondary p-1"
            aria-label={t('auth.audience')}
          >
            <Button className="flex-1" variant="primary">
              {t('auth.admin')}
            </Button>
            <Button className="flex-1" variant="ghost" isDisabled>
              {t('auth.kid')}
            </Button>
          </div>

          {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
            <div
              ref={googleContainer}
              className="flex min-h-11 justify-center"
            />
          )}

          {step === 'email' ? (
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void requestCode();
              }}
            >
              <TextField value={email} onChange={setEmail} isRequired fullWidth>
                <Label>{t('auth.emailLabel')}</Label>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder={t('auth.emailPlaceholder')}
                />
              </TextField>
              <Button
                type="submit"
                variant="primary"
                isPending={pending}
                fullWidth
              >
                {t('auth.requestCode')}
              </Button>
            </form>
          ) : (
            <form
              className="flex flex-col items-center gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void finish(() =>
                  signInWithEmail(email.trim().toLowerCase(), otp),
                );
              }}
            >
              <p className="text-center text-sm text-muted">
                {t('auth.codeSent', { email })}
              </p>
              <div className="flex flex-col items-center gap-2">
                <Label>{t('auth.codeLabel')}</Label>
                <InputOTP
                  aria-label={t('auth.codeLabel')}
                  data-testid="admin-otp-input"
                  maxLength={6}
                  value={otp}
                  onChange={setOtp}
                >
                  <InputOTP.Group>
                    {[0, 1, 2, 3, 4, 5].map((index) => (
                      <InputOTP.Slot key={index} index={index} />
                    ))}
                  </InputOTP.Group>
                </InputOTP>
              </div>
              <Button
                type="submit"
                variant="primary"
                isPending={pending}
                fullWidth
              >
                {t('auth.verifyCode')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onPress={() => setStep('email')}
              >
                {t('auth.changeEmail')}
              </Button>
            </form>
          )}
          {error && <FieldError>{error}</FieldError>}
        </Card.Content>
      </Card>
    </main>
  );
}

export default SignInPage;
