import { useEffect, useReducer, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { newIdempotencyKey } from '@/api/client';
import { errorCode, errorKey, errorMessage } from '@/api/errors';
import { useAuthorizePayment, useLookupRecipient, useMe } from '@/api/hooks';
import type { Me } from '@/api/types';
import { Amount } from '@/components/Amount';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CodeInput } from '@/components/CodeInput';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { TextField } from '@/components/TextField';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { useLanguage } from '@/i18n/useLanguage';
import { cn } from '@/lib/cn';
import { centimesToInput, currencySymbol, formatAmount, isolate, parseAmount } from '@/lib/money';
import { formatPhoneLocal, normalisePhone } from '@/lib/phone';
import { SendOutcome } from './SendOutcome';
import { useSubmitTransfer } from './useSubmitTransfer';
import { FORM_STEPS, initialSendState, sendReducer, type Recipient, type SendAction, type SendState } from './sendState';

const NOTE_MAX = 140;
const HEADING_ID = 'send-step-heading';

export function SendPage() {
  const me = useMe().data as Me; // RequireAuth guarantees it
  const [state, dispatch] = useReducer(sendReducer, initialSendState);

  // Move focus to the new step's heading so screen readers announce it.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    document.getElementById(HEADING_ID)?.focus();
  }, [state.step]);

  return (
    <div className="mx-auto flex max-w-form flex-col gap-lg">
      {state.step !== 'outcome' && <StepIndicator state={state} />}
      {state.step === 'recipient' && <RecipientStep me={me} state={state} dispatch={dispatch} />}
      {state.step === 'amount' && <AmountStep me={me} state={state} dispatch={dispatch} />}
      {state.step === 'review' && <ReviewStep state={state} dispatch={dispatch} />}
      {state.step === 'pin' && <PinStep state={state} dispatch={dispatch} />}
      {state.step === 'outcome' && state.outcome && (
        <SendOutcome state={state} outcome={state.outcome} dispatch={dispatch} headingId={HEADING_ID} />
      )}
    </div>
  );
}

interface StepProps {
  state: SendState;
  dispatch: (action: SendAction) => void;
}

function StepIndicator({ state }: { state: SendState }) {
  const { t } = useTranslation();
  const current = FORM_STEPS.indexOf(state.step) + 1;
  return (
    <div className="flex flex-col gap-xs">
      <p className="text-small text-slate">
        {t('common.stepOf', { current, total: FORM_STEPS.length })} · {t(`send.steps.${state.step}`)}
      </p>
      <ol className="flex gap-1" aria-hidden>
        {FORM_STEPS.map((step, index) => (
          <li key={step} className={cn('h-1 flex-1 rounded-full', index < current ? 'bg-action' : 'bg-line')} />
        ))}
      </ol>
    </div>
  );
}

function RecipientSummary({ recipient }: { recipient: Recipient }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-xs">
        <span className="text-body font-medium text-ink">{recipient.display_name}</span>
        {recipient.verified && <VerifiedBadge />}
      </div>
      <bdi dir="ltr" className="font-mono text-small text-slate">
        {formatPhoneLocal(recipient.phone)}
      </bdi>
    </div>
  );
}

// --- 1. Recipient -------------------------------------------------------------------------------

function RecipientStep({ me, state, dispatch }: StepProps & { me: Me }) {
  const { t } = useTranslation();
  const lookup = useLookupRecipient();
  const [value, setValue] = useState(state.recipient ? formatPhoneLocal(state.recipient.phone) : '');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [found, setFound] = useState<Recipient | null>(state.recipient);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFound(null);
    lookup.reset();
    const phone = normalisePhone(value);
    if (!phone) {
      setFieldError(t('auth.phone.invalid'));
      return;
    }
    if (phone === me.phone) {
      setFieldError(t('errors.same_account'));
      return;
    }
    setFieldError(null);
    lookup.mutate(phone, { onSuccess: (r) => setFound({ ...r, phone }) });
  };

  const lookupError = lookup.isError ? errorMessage(lookup.error, t) : null;

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader titleId={HEADING_ID} title={t('send.recipient.title')} />
      <form onSubmit={submit} noValidate className="flex flex-col gap-md">
        <TextField
          label={t('send.recipient.label')}
          hint={t('send.recipient.hint')}
          error={fieldError ?? lookupError}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setFound(null);
          }}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          dir="ltr"
          name="recipient-phone"
          autoFocus
        />
        {!found && (
          <Button type="submit" fullWidth loading={lookup.isPending}>
            {t('send.recipient.submit')}
          </Button>
        )}
      </form>

      {found && (
        <div className="flex flex-col gap-md" aria-live="polite">
          <Card className="flex flex-col gap-sm">
            <RecipientSummary recipient={found} />
            {!found.verified && <Notice tone="info">{t('send.recipient.unverified')}</Notice>}
          </Card>
          <Button fullWidth onClick={() => dispatch({ type: 'recipientChosen', recipient: found })}>
            {t('common.continue')}
          </Button>
        </div>
      )}
    </div>
  );
}

// --- 2. Amount ----------------------------------------------------------------------------------

function AmountStep({ me, state, dispatch }: StepProps & { me: Me }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const recipient = state.recipient as Recipient;
  const [value, setValue] = useState(() => (state.amount === null ? '' : centimesToInput(state.amount, language)));
  const [note, setNote] = useState(state.note);
  const [error, setError] = useState<string | null>(null);
  const [noteError, setNoteError] = useState<string | null>(null);

  const remainingToday = Math.max(0, me.limits.daily_outflow_limit - me.limits.daily_outflow_used);
  const balance = me.wallet.balance;
  const parsed = parseAmount(value);
  const amount = parsed.ok ? parsed.centimes : null;
  const overDaily = amount !== null && amount > remainingToday;
  const overBalance = amount !== null && !overDaily && amount > balance;
  const fmt = (c: number) => isolate(formatAmount(c, language));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    let nextError: string | null = null;
    if (!parsed.ok) nextError = t(`send.amount.errors.${parsed.error}`);
    else if (parsed.centimes <= 0) nextError = t('send.amount.errors.zero');
    setError(nextError);
    const nextNoteError = note.trim().length > NOTE_MAX ? t('send.amount.errors.noteTooLong') : null;
    setNoteError(nextNoteError);
    // Warn before submitting: these would be refused by the server anyway.
    if (nextError || nextNoteError || overDaily || overBalance || amount === null) return;
    dispatch({ type: 'amountChosen', amount, note: note.trim() });
  };

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader titleId={HEADING_ID} title={t('send.amount.title')} onBack={() => dispatch({ type: 'goTo', step: 'recipient' })} />
      <Card>
        <RecipientSummary recipient={recipient} />
      </Card>
      <form onSubmit={submit} noValidate className="flex flex-col gap-md">
        <TextField
          label={t('send.amount.label')}
          hint={t('send.amount.available', { balance: fmt(balance) })}
          error={error}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          inputMode="decimal"
          autoComplete="off"
          dir="ltr"
          name="amount"
          suffix={currencySymbol(language)}
          className="font-mono text-h3"
          autoFocus
        />
        {overDaily ? (
          <Notice tone="caution" live>
            {t('send.amount.overDaily', { remaining: fmt(remainingToday) })}
          </Notice>
        ) : overBalance ? (
          <Notice tone="caution" live>
            {t('send.amount.overBalance', { balance: fmt(balance) })}
          </Notice>
        ) : (
          <p className="text-small text-slate">{t('send.amount.remaining', { remaining: fmt(remainingToday) })}</p>
        )}
        <TextField
          label={t('send.amount.noteLabel')}
          optionalLabel={t('common.optional')}
          hint={t('send.amount.noteHint')}
          error={noteError}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={NOTE_MAX}
          name="note"
        />
        <Button type="submit" fullWidth>
          {t('common.continue')}
        </Button>
      </form>
    </div>
  );
}

// --- 3. Review ----------------------------------------------------------------------------------

function ReviewStep({ state, dispatch }: StepProps) {
  const { t } = useTranslation();
  const recipient = state.recipient as Recipient;
  const amount = state.amount as number;
  return (
    <div className="flex flex-col gap-lg">
      <PageHeader titleId={HEADING_ID} title={t('send.review.title')} onBack={() => dispatch({ type: 'goTo', step: 'amount' })} />
      <Card className="flex flex-col gap-md">
        <dl className="flex flex-col gap-md">
          <div className="flex flex-col gap-1">
            <dt className="text-small text-slate">{t('send.review.to')}</dt>
            <dd>
              <RecipientSummary recipient={recipient} />
            </dd>
          </div>
          <div className="flex flex-col gap-1 border-t border-line pt-md">
            <dt className="text-small text-slate">{t('send.review.amount')}</dt>
            <dd className="text-h2 font-medium text-ink" data-testid="review-amount">
              <Amount value={amount} />
            </dd>
          </div>
          {state.note && (
            <div className="flex flex-col gap-1 border-t border-line pt-md">
              <dt className="text-small text-slate">{t('send.review.note')}</dt>
              <dd className="break-words text-body text-ink">{state.note}</dd>
            </div>
          )}
        </dl>
      </Card>
      <p className="text-small text-slate">{t('send.review.notice')}</p>
      <div className="flex flex-col gap-sm sm:flex-row-reverse">
        <Button fullWidth onClick={() => dispatch({ type: 'confirmed', idempotencyKey: newIdempotencyKey() })}>
          {t('send.review.confirm')}
        </Button>
        <Button fullWidth variant="secondary" onClick={() => dispatch({ type: 'goTo', step: 'amount' })}>
          {t('common.change')}
        </Button>
      </div>
    </div>
  );
}

// --- 4. PIN + submit ----------------------------------------------------------------------------

function PinStep({ state, dispatch }: StepProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const authorize = useAuthorizePayment();
  const transfer = useSubmitTransfer(state, dispatch);
  const [pin, setPin] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recipient = state.recipient as Recipient;
  const amount = state.amount as number;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setFieldError(t('send.pin.invalid'));
      return;
    }
    setFieldError(null);
    authorize.mutate(pin, {
      onSuccess: ({ payment_auth_token }) => {
        dispatch({ type: 'authorized', paymentAuthToken: payment_auth_token });
        transfer.submit(payment_auth_token);
      },
      onError: () => {
        setPin('');
        inputRef.current?.focus();
      },
    });
  };

  const authError = authorize.isError ? errorMessage(authorize.error, t) : null;
  const locked = errorCode(authorize.error) === 'pin_locked';
  const busy = authorize.isPending || transfer.isPending;

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader
        titleId={HEADING_ID}
        title={t('send.pin.title')}
        subtitle={t('send.pin.subtitle', {
          amount: isolate(formatAmount(amount, language)),
          name: recipient.display_name,
        })}
        onBack={busy ? undefined : () => dispatch({ type: 'goTo', step: 'review' })}
      />
      {state.pinNotice && !authorize.isError && <Notice tone="info" title={t(errorKey(state.pinNotice))} live />}
      <form onSubmit={submit} noValidate className="flex flex-col gap-md">
        <CodeInput
          ref={inputRef}
          label={t('send.pin.label')}
          value={pin}
          onChange={setPin}
          error={fieldError ?? (locked ? null : authError)}
          secret
          autoFocus
          disabled={busy || locked}
          name="payment-pin"
        />
        {locked && <Notice tone="caution" title={authError} live />}
        <Button type="submit" fullWidth loading={busy} disabled={locked}>
          {busy ? t('send.processing') : t('send.pin.submit')}
        </Button>
      </form>
    </div>
  );
}
