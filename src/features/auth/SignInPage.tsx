import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { errorCode, errorMessage } from '@/api/errors';
import { queryKeys, useRequestOtp, useVerifyOtp } from '@/api/hooks';
import type { Me, NextStep, OtpRequestResponse } from '@/api/types';
import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { CodeInput } from '@/components/CodeInput';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { TextField } from '@/components/TextField';
import { formatSeconds, useCountdown } from '@/hooks/useCountdown';
import { isolate } from '@/lib/money';
import { formatPhoneLocal, normalisePhone } from '@/lib/phone';
import { onboardingPath } from './onboarding';
import { APP_HOME } from '@/paths';

const NEXT_STEP_PATH: Record<NextStep, string> = {
  set_pin: '/onboarding/pin',
  complete_kyc: '/onboarding/kyc',
  ready: APP_HOME,
};

export function SignInPage() {
  const queryClient = useQueryClient();
  // Only cached data: the sign-in page never fetches /me itself (avoids redirect loops on 401).
  const cachedMe = queryClient.getQueryData<Me>(queryKeys.me);
  const [otpRequest, setOtpRequest] = useState<{ phone: string; response: OtpRequestResponse } | null>(null);

  if (cachedMe) return <Navigate to={onboardingPath(cachedMe) ?? APP_HOME} replace />;

  return (
    <AuthLayout>
      {otpRequest ? (
        <OtpStep
          phone={otpRequest.phone}
          initial={otpRequest.response}
          onChangeNumber={() => setOtpRequest(null)}
        />
      ) : (
        <PhoneStep onSent={(phone, response) => setOtpRequest({ phone, response })} />
      )}
    </AuthLayout>
  );
}

function PhoneStep({ onSent }: { onSent: (phone: string, response: OtpRequestResponse) => void }) {
  const { t } = useTranslation();
  const requestOtp = useRequestOtp();
  const [value, setValue] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const phone = normalisePhone(value);
    if (!phone) {
      setFieldError(t('auth.phone.invalid'));
      return;
    }
    setFieldError(null);
    requestOtp.mutate(phone, { onSuccess: (response) => onSent(phone, response) });
  };

  const serverError = requestOtp.isError ? errorMessage(requestOtp.error, t) : null;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-lg">
      <PageHeader title={t('auth.phone.title')} subtitle={t('auth.phone.subtitle')} />
      <TextField
        label={t('auth.phone.label')}
        hint={t('auth.phone.hint')}
        error={fieldError ?? (errorCode(requestOtp.error) === 'phone_invalid' ? serverError : null)}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        dir="ltr"
        autoFocus
        name="phone"
      />
      {serverError && errorCode(requestOtp.error) !== 'phone_invalid' && <Notice tone="neutral" title={serverError} live />}
      <Button type="submit" fullWidth loading={requestOtp.isPending}>
        {t('auth.phone.submit')}
      </Button>
    </form>
  );
}

function OtpStep({
  phone,
  initial,
  onChangeNumber,
}: {
  phone: string;
  initial: OtpRequestResponse;
  onChangeNumber: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const verifyOtp = useVerifyOtp();
  const requestOtp = useRequestOtp();
  const [requestId, setRequestId] = useState(initial.otp_request_id);
  const [code, setCode] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const { remaining, restart } = useCountdown(initial.resend_after);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setFieldError(t('auth.otp.invalid'));
      return;
    }
    setFieldError(null);
    verifyOtp.mutate(
      { otpRequestId: requestId, code },
      {
        onSuccess: (data) => void navigate(NEXT_STEP_PATH[data.next_step] ?? APP_HOME, { replace: true }),
        onError: () => {
          setCode('');
          inputRef.current?.focus();
        },
      },
    );
  };

  const resend = () => {
    setResent(false);
    verifyOtp.reset();
    requestOtp.mutate(phone, {
      onSuccess: (response) => {
        setRequestId(response.otp_request_id);
        restart(response.resend_after);
        setResent(true);
        setCode('');
        inputRef.current?.focus();
      },
    });
  };

  const error = fieldError ?? (verifyOtp.isError ? errorMessage(verifyOtp.error, t) : null);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-lg">
      <PageHeader
        title={t('auth.otp.title')}
        subtitle={t('auth.otp.subtitle', { phone: isolate(formatPhoneLocal(phone)) })}
        onBack={onChangeNumber}
      />
      <CodeInput ref={inputRef} label={t('auth.otp.label')} value={code} onChange={setCode} error={error} autoFocus name="otp" />
      {resent && !requestOtp.isError && <Notice tone="info" title={t('auth.otp.resent')} live />}
      {requestOtp.isError && <Notice tone="neutral" title={errorMessage(requestOtp.error, t)} live />}
      <Button type="submit" fullWidth loading={verifyOtp.isPending}>
        {t('auth.otp.submit')}
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <Button variant="ghost" onClick={resend} disabled={remaining > 0} loading={requestOtp.isPending}>
          {remaining > 0 ? t('auth.otp.resendIn', { time: formatSeconds(remaining) }) : t('auth.otp.resend')}
        </Button>
        <Button variant="ghost" onClick={onChangeNumber}>
          {t('auth.otp.changeNumber')}
        </Button>
      </div>
    </form>
  );
}
