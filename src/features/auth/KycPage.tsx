import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { errorCode, errorMessage } from '@/api/errors';
import { useSubmitKyc, useWilayas } from '@/api/hooks';
import { isApiError } from '@/api/client';
import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import { todayInAlgiers } from '@/lib/dates';
import { RequireSession } from './guards';
import { EMPTY_KYC_FORM, KYC_FIELDS, toKycBody, validateKyc, type KycErrors, type KycField, type KycForm } from './kycValidation';
import { APP_HOME } from '@/paths';

export function KycPage() {
  return (
    <RequireSession>
      {(me) => {
        if (!me.has_pin) return <Navigate to="/onboarding/pin" replace />;
        if (me.kyc_level >= 1) return <Navigate to={APP_HOME} replace />;
        return <KycFormView />;
      }}
    </RequireSession>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-md rounded-card border border-line bg-white p-md">
      <legend className="px-xs text-h3 font-medium text-ink">{title}</legend>
      <div className="grid gap-md sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function KycFormView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const wilayas = useWilayas();
  const submitKyc = useSubmitKyc();
  const [form, setForm] = useState<KycForm>(EMPTY_KYC_FORM);
  const [errors, setErrors] = useState<KycErrors>({});
  const [showSummary, setShowSummary] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const today = todayInAlgiers();

  const set = (field: KycField) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const focusFirstError = (next: KycErrors) => {
    const first = KYC_FIELDS.find((f) => next[f]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = validateKyc(form, today);
    setErrors(next);
    const invalid = Object.values(next).some(Boolean);
    setShowSummary(invalid);
    if (invalid) {
      focusFirstError(next);
      return;
    }
    submitKyc.mutate(toKycBody(form), {
      onSuccess: () => void navigate(APP_HOME, { replace: true }),
      onError: (error) => {
        const code = errorCode(error);
        if (code === 'kyc_already_done') {
          void navigate(APP_HOME, { replace: true });
        } else if (code === 'nin_already_registered') {
          setErrors((e) => ({ ...e, nin: 'errors.nin_already_registered' }));
        } else if (code === 'validation_error' && isApiError(error) && Array.isArray(error.details.fields)) {
          // details.fields look like "body.nin"
          const serverErrors: KycErrors = {};
          for (const path of error.details.fields as unknown[]) {
            const field = String(path).split('.').pop() as KycField;
            if (KYC_FIELDS.includes(field)) serverErrors[field] = 'auth.kyc.errors.check';
          }
          setErrors(serverErrors);
          focusFirstError(serverErrors);
        }
      },
    });
  };

  const field = (name: KycField, props: Partial<Parameters<typeof TextField>[0]> = {}) => (
    <TextField
      name={name}
      label={t(`auth.kyc.fields.${name}`)}
      value={form[name]}
      onChange={(e) => set(name)(e.target.value)}
      error={errors[name] ? t(errors[name]) : null}
      required
      {...props}
    />
  );

  const serverError =
    submitKyc.isError && !['nin_already_registered', 'validation_error'].includes(errorCode(submitKyc.error) ?? '')
      ? errorMessage(submitKyc.error, t)
      : null;

  return (
    <AuthLayout wide>
      <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-lg">
        <PageHeader title={t('auth.kyc.title')} subtitle={t('auth.kyc.subtitle')} />
        {showSummary && <Notice tone="caution" title={t('auth.kyc.errors.summary')} live />}

        <Section title={t('auth.kyc.sections.identity')}>
          {field('first_name', { autoComplete: 'given-name', maxLength: 100 })}
          {field('last_name', { autoComplete: 'family-name', maxLength: 100 })}
          {field('birth_date', { type: 'date', max: today, autoComplete: 'bday' })}
          {field('birth_place', { maxLength: 100 })}
          {field('nationality', {
            hint: t('auth.kyc.hints.nationality'),
            maxLength: 2,
            autoCapitalize: 'characters',
            dir: 'ltr',
            className: 'uppercase',
          })}
        </Section>

        <Section title={t('auth.kyc.sections.address')}>
          {field('address', { autoComplete: 'street-address', maxLength: 300, containerClassName: 'sm:col-span-2' })}
          <SelectField
            name="home_wilaya"
            label={t('auth.kyc.fields.home_wilaya')}
            value={form.home_wilaya}
            onChange={(e) => set('home_wilaya')(e.target.value)}
            error={errors.home_wilaya ? t(errors.home_wilaya) : wilayas.isError ? t('common.loadError') : null}
            disabled={!wilayas.data}
            required
          >
            <option value="">{wilayas.isPending ? t('auth.kyc.wilayasLoading') : t('auth.kyc.wilayaPlaceholder')}</option>
            {wilayas.data?.map((w) => (
              <option key={w.code} value={w.name}>
                {`${w.code} · ${w.name}`}
              </option>
            ))}
          </SelectField>
        </Section>

        <Section title={t('auth.kyc.sections.document')}>
          {field('nin', {
            hint: t('auth.kyc.hints.nin'),
            inputMode: 'numeric',
            maxLength: 18,
            dir: 'ltr',
            autoComplete: 'off',
            className: 'font-mono',
            containerClassName: 'sm:col-span-2',
          })}
          {field('id_document_number', { dir: 'ltr', autoComplete: 'off' })}
          {field('id_issue_place', { maxLength: 100 })}
          {field('id_issue_date', { type: 'date', max: today })}
          {field('id_expiry_date', { type: 'date', min: today })}
        </Section>

        {serverError && <Notice tone="neutral" title={serverError} live />}
        <Button type="submit" fullWidth loading={submitKyc.isPending} className="sm:ms-auto sm:w-auto">
          {t('auth.kyc.submit')}
        </Button>
      </form>
    </AuthLayout>
  );
}
