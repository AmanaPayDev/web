import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { errorCode, errorMessage } from '@/api/errors';
import { useSetPin } from '@/api/hooks';
import type { Me } from '@/api/types';
import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { CodeInput } from '@/components/CodeInput';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { isTrivialPin, PIN_PATTERN } from '@/lib/pin';
import { RequireSession } from './guards';
import { APP_HOME } from '@/paths';

export function SetPinPage() {
  return <RequireSession>{(me) => (me.has_pin ? <Navigate to={afterPin(me)} replace /> : <SetPinForm me={me} />)}</RequireSession>;
}

function afterPin(me: Me): string {
  return me.kyc_level < 1 ? '/onboarding/kyc' : APP_HOME;
}

function SetPinForm({ me }: { me: Me }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setPin = useSetPin();
  const [pin, setPinValue] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ pin?: string; confirm?: string }>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!PIN_PATTERN.test(pin)) next.pin = t('auth.pin.invalid');
    else if (isTrivialPin(pin)) next.pin = t('auth.pin.weak');
    else if (confirm !== pin) next.confirm = t('auth.pin.mismatch');
    setErrors(next);
    if (next.pin || next.confirm) return;
    setPin.mutate(pin, {
      onSuccess: () => void navigate(afterPin(me), { replace: true }),
      onError: (error) => {
        if (errorCode(error) === 'pin_already_set') void navigate(afterPin(me), { replace: true });
      },
    });
  };

  const serverError = setPin.isError ? errorMessage(setPin.error, t) : null;

  return (
    <AuthLayout>
      <form onSubmit={submit} noValidate className="flex flex-col gap-lg">
        <PageHeader title={t('auth.pin.title')} subtitle={t('auth.pin.subtitle')} />
        <CodeInput label={t('auth.pin.label')} hint={t('auth.pin.hint')} value={pin} onChange={setPinValue} error={errors.pin} secret autoFocus name="pin" />
        <CodeInput label={t('auth.pin.confirmLabel')} value={confirm} onChange={setConfirm} error={errors.confirm} secret name="pin-confirm" />
        {serverError && <Notice tone="neutral" title={serverError} live />}
        <Button type="submit" fullWidth loading={setPin.isPending}>
          {t('auth.pin.submit')}
        </Button>
      </form>
    </AuthLayout>
  );
}
