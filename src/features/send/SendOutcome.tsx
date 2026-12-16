import { CircleX, Clock, Fingerprint, ShieldCheck, WifiOff, type LucideIcon } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { errorKey, errorMessage, failureKey } from '@/api/errors';
import { useSendChallengeOtp, useVerifyChallenge } from '@/api/hooks';
import type { PaymentResult } from '@/api/types';
import { Amount } from '@/components/Amount';
import { Button, ButtonLink } from '@/components/Button';
import { CodeInput } from '@/components/CodeInput';
import { Notice } from '@/components/Notice';
import { useLanguage } from '@/i18n/useLanguage';
import { cn } from '@/lib/cn';
import { formatAmount, isolate } from '@/lib/money';
import { useSubmitTransfer } from './useSubmitTransfer';
import type { Outcome, Recipient, SendAction, SendState } from './sendState';
import { APP_HOME } from '@/paths';

interface SendOutcomeProps {
  state: SendState;
  outcome: Outcome;
  dispatch: (action: SendAction) => void;
  headingId: string;
}

export function SendOutcome({ state, outcome, dispatch, headingId }: SendOutcomeProps) {
  if (outcome.kind === 'interrupted') return <Interrupted state={state} dispatch={dispatch} headingId={headingId} />;
  if (outcome.kind === 'requestError') {
    return <RequestError code={outcome.code} dispatch={dispatch} headingId={headingId} />;
  }
  return <ResultView state={state} result={outcome.result} dispatch={dispatch} headingId={headingId} />;
}

/** Icon in a tinted circle + heading + body. Status = icon + words + colour. */
function OutcomeLayout({
  icon: Icon,
  tone,
  title,
  headingId,
  children,
  actions,
}: {
  icon: LucideIcon;
  tone: 'verified' | 'caution' | 'neutral';
  title: string;
  headingId: string;
  children?: ReactNode;
  actions: ReactNode;
}) {
  const toneClass = {
    verified: 'bg-verified-bg text-verified',
    caution: 'bg-caution-bg text-caution',
    neutral: 'bg-tint text-slate',
  }[tone];
  return (
    <section className="flex flex-col items-center gap-md text-center" aria-labelledby={headingId} data-testid="send-outcome">
      <span className={cn('flex h-16 w-16 items-center justify-center rounded-full', toneClass)}>
        <Icon aria-hidden className="h-8 w-8" strokeWidth={1.75} />
      </span>
      <h1 id={headingId} tabIndex={-1} className="text-h2 font-semibold text-ink outline-none">
        {title}
      </h1>
      <div className="flex w-full flex-col items-center gap-sm text-body text-slate">{children}</div>
      <div className="flex w-full flex-col gap-sm pt-sm">{actions}</div>
    </section>
  );
}

function HomeActions({ dispatch, secondary = 'newPayment' }: { dispatch: (a: SendAction) => void; secondary?: 'newPayment' | 'history' }) {
  const { t } = useTranslation();
  return (
    <>
      <ButtonLink to={APP_HOME} fullWidth>
        {t('common.backHome')}
      </ButtonLink>
      {secondary === 'newPayment' ? (
        <Button variant="secondary" fullWidth onClick={() => dispatch({ type: 'reset' })}>
          {t('send.result.newPayment')}
        </Button>
      ) : (
        <ButtonLink to="/history" variant="secondary" fullWidth>
          {t('send.result.viewHistory')}
        </ButtonLink>
      )}
    </>
  );
}

function ResultView({
  state,
  result,
  dispatch,
  headingId,
}: {
  state: SendState;
  result: PaymentResult;
  dispatch: (a: SendAction) => void;
  headingId: string;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const recipient = state.recipient as Recipient;

  switch (result.status) {
    case 'COMPLETED':
      return (
        <OutcomeLayout
          icon={ShieldCheck}
          tone="verified"
          title={t('send.result.completed.title')}
          headingId={headingId}
          actions={<HomeActions dispatch={dispatch} />}
        >
          <p className="text-h2 font-medium text-ink">
            <Amount value={result.amount} />
          </p>
          <p>
            {t('send.result.completed.body', {
              amount: isolate(formatAmount(result.amount, language)),
              name: recipient.display_name,
            })}
          </p>
        </OutcomeLayout>
      );
    case 'ON_HOLD':
      return (
        <OutcomeLayout
          icon={Clock}
          tone="caution"
          title={t('send.result.onHold.title')}
          headingId={headingId}
          actions={<HomeActions dispatch={dispatch} secondary="history" />}
        >
          <p className="text-h3 font-medium text-ink">
            <Amount value={result.amount} />
          </p>
          <p>{t('send.result.onHold.body')}</p>
        </OutcomeLayout>
      );
    case 'CHALLENGE_REQUIRED':
      return <Challenge result={result} dispatch={dispatch} headingId={headingId} />;
    case 'FAILED':
    default:
      return (
        <OutcomeLayout
          icon={CircleX}
          tone="neutral"
          title={t('send.result.failed.title')}
          headingId={headingId}
          actions={
            result.failure_code === 'declined' ? (
              <HomeActions dispatch={dispatch} secondary="history" />
            ) : (
              <>
                <Button fullWidth onClick={() => dispatch({ type: 'goTo', step: 'amount' })}>
                  {t('send.result.changeAmount')}
                </Button>
                <ButtonLink to={APP_HOME} variant="secondary" fullWidth>
                  {t('common.backHome')}
                </ButtonLink>
              </>
            )
          }
        >
          <p>{t(failureKey(result.failure_code))}</p>
        </OutcomeLayout>
      );
  }
}

/** CHALLENGE_REQUIRED: step-up with an SMS code sent to the payer's phone. */
function Challenge({
  result,
  dispatch,
  headingId,
}: {
  result: PaymentResult;
  dispatch: (a: SendAction) => void;
  headingId: string;
}) {
  const { t } = useTranslation();
  const sendOtp = useSendChallengeOtp();
  const verify = useVerifyChallenge();
  const [code, setCode] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const sent = sendOtp.isSuccess;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setFieldError(t('auth.otp.invalid'));
      return;
    }
    setFieldError(null);
    verify.mutate(
      { transactionId: result.transaction_id, code },
      {
        onSuccess: (next) => dispatch({ type: 'outcome', outcome: { kind: 'result', result: next } }),
        onError: () => setCode(''),
      },
    );
  };

  return (
    <OutcomeLayout
      icon={Fingerprint}
      tone="caution"
      title={t('send.result.challenge.title')}
      headingId={headingId}
      actions={
        sent ? (
          <form onSubmit={submit} noValidate className="flex flex-col gap-md text-start">
            <Notice tone="info" title={t('send.result.challenge.sent')} live />
            <CodeInput
              label={t('send.result.challenge.label')}
              value={code}
              onChange={setCode}
              error={fieldError ?? (verify.isError ? errorMessage(verify.error, t) : null)}
              autoFocus
              name="challenge-otp"
            />
            <Button type="submit" fullWidth loading={verify.isPending}>
              {t('send.result.challenge.submit')}
            </Button>
            <Button variant="ghost" onClick={() => sendOtp.mutate(result.transaction_id)} loading={sendOtp.isPending}>
              {t('send.result.challenge.resend')}
            </Button>
          </form>
        ) : (
          <>
            {sendOtp.isError && <Notice tone="neutral" title={errorMessage(sendOtp.error, t)} live />}
            <Button fullWidth onClick={() => sendOtp.mutate(result.transaction_id)} loading={sendOtp.isPending}>
              {t('send.result.challenge.send')}
            </Button>
            <ButtonLink to={APP_HOME} variant="secondary" fullWidth>
              {t('common.backHome')}
            </ButtonLink>
          </>
        )
      }
    >
      <p className="text-h3 font-medium text-ink">
        <Amount value={result.amount} />
      </p>
      <p>{t('send.result.challenge.body')}</p>
    </OutcomeLayout>
  );
}

/** The API refused the request: explain calmly, offer the next step. */
function RequestError({
  code,
  dispatch,
  headingId,
}: {
  code: string | null;
  dispatch: (a: SendAction) => void;
  headingId: string;
}) {
  const { t } = useTranslation();
  const amountRelated = code === 'daily_limit_reached' || code === 'amount_invalid';
  const recipientRelated = code === 'same_account' || code === 'recipient_cannot_receive' || code === 'recipient_not_found';
  return (
    <OutcomeLayout
      icon={CircleX}
      tone="neutral"
      title={t('send.result.requestError.title')}
      headingId={headingId}
      actions={
        <>
          {amountRelated && (
            <Button fullWidth onClick={() => dispatch({ type: 'goTo', step: 'amount' })}>
              {t('send.result.changeAmount')}
            </Button>
          )}
          {recipientRelated && (
            <Button fullWidth onClick={() => dispatch({ type: 'goTo', step: 'recipient' })}>
              {t('send.recipient.change')}
            </Button>
          )}
          <ButtonLink to={APP_HOME} variant={amountRelated || recipientRelated ? 'secondary' : 'primary'} fullWidth>
            {t('common.backHome')}
          </ButtonLink>
        </>
      }
    >
      <p>{t(errorKey(code))}</p>
    </OutcomeLayout>
  );
}

/** Network failure mid-payment: retrying reuses the same Idempotency-Key, so it can't pay twice. */
function Interrupted({ state, dispatch, headingId }: { state: SendState; dispatch: (a: SendAction) => void; headingId: string }) {
  const { t } = useTranslation();
  const transfer = useSubmitTransfer(state, dispatch);
  return (
    <OutcomeLayout
      icon={WifiOff}
      tone="neutral"
      title={t('send.interrupted.title')}
      headingId={headingId}
      actions={
        <>
          <Button
            fullWidth
            loading={transfer.isPending}
            onClick={() => (state.paymentAuthToken ? transfer.submit(state.paymentAuthToken) : dispatch({ type: 'authExpired' }))}
          >
            {t('common.retry')}
          </Button>
          <ButtonLink to="/history" variant="secondary" fullWidth>
            {t('send.result.viewHistory')}
          </ButtonLink>
        </>
      }
    >
      <p>{t('send.interrupted.body')}</p>
    </OutcomeLayout>
  );
}
