import {
  ArrowLeft,
  BatteryFull,
  Check,
  ChevronDown,
  FileText,
  IdCard,
  Info,
  Landmark,
  Lock,
  MessageSquareWarning,
  QrCode,
  ScanEye,
  Send,
  ShieldCheck,
  Signal,
  Wallet,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Transaction } from '@/api/types';
import { Amount } from '@/components/Amount';
import { SkipLink } from '@/components/AppShell';
import { ButtonLink } from '@/components/Button';
import { DirectionalIcon } from '@/components/DirectionalIcon';
import { LanguageSelect } from '@/components/LanguageSwitcher';
import { Logo } from '@/components/Logo';
import { TransactionRow } from '@/components/TransactionRow';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { useLanguage } from '@/i18n/useLanguage';
import { currencySymbol, formatAmount, parseAmount } from '@/lib/money';
import { APP_HOME } from '@/paths';

/**
 * Public landing page at `/`. Static: it makes no API calls, so it never triggers the session-expired
 * redirect. Sign-up and sign-in are the same phone + OTP flow (`/sign-in`); "Se connecter" goes to the
 * dashboard instead, so a visitor who still has a session lands there directly (the auth guard sends
 * everyone else to `/sign-in`).
 *
 * Design: left-aligned; the detail comes from the product itself, never decoration. A white header
 * over an Amana green hero (the footer's colour), then light sections. The hero pairs a live sentence ("Vous envoyez [montant] DA à Karim M. ✓") with the app's review screen, and
 * typing the amount updates the phone. Further down, each step shows a fragment of its real screen,
 * protection shows a payment's actual journey, and "send money" shows the app's own history rows.
 * Amana green and gold close the page (VISUAL_IDENTITY §3, §5, §8).
 */
export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SkipLink />
      <LandingHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Hero />
        <Steps />
        <Protection />
        <Features />
        <Faq />
        <Closing />
      </main>
      <LandingFooter />
    </div>
  );
}

// --- Shared sample data: one story across the page (Karim M., 4 500,00 DA, 14:32) -------------------

const RECIPIENT_PHONE = '+2135****67';
const DEFAULT_AMOUNT = 450000; // 4 500,00 DA
const RESOLVE_AFTER_MS = 700;

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

function Initials({ name }: { name: string }) {
  const letters = name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2);
  return (
    <span
      aria-hidden
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tint text-small font-medium text-action"
    >
      {letters}
    </span>
  );
}

// --- Header ---------------------------------------------------------------------------------------

function LandingHeader() {
  const { t } = useTranslation();
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-content items-center justify-between gap-sm px-sm md:px-md">
        {/* The logo's light wordmark only sits on Amana green: its primary version, as a small tile. */}
        <Link to="/" className="flex min-h-touch items-center rounded" aria-label={t('app.name')}>
          <span className="flex h-10 items-center rounded-sm bg-amana px-xs">
            <Logo height={28} label="" />
          </span>
        </Link>
        <div className="flex items-center gap-sm">
          <LanguageSelect />
          <Link
            to={APP_HOME}
            className="inline-flex min-h-touch items-center rounded px-xs text-small font-medium text-ink underline-offset-4 transition-colors hover:text-action hover:underline"
          >
            {t('landing.nav.signIn')}
          </Link>
        </div>
      </div>
    </header>
  );
}

// --- Hero -----------------------------------------------------------------------------------------

function Hero() {
  const { t } = useTranslation();
  const language = useLanguage();
  const symbol = currencySymbol(language);
  const formatPlain = (centimes: number) => formatAmount(centimes, language).replace(symbol, '').trim();
  const [value, setValue] = useState(() => formatPlain(DEFAULT_AMOUNT));
  const parsed = parseAmount(value);
  const amount = parsed.ok && parsed.centimes > 0 ? parsed.centimes : null;
  const [lastAmount, setLastAmount] = useState(DEFAULT_AMOUNT);
  if (amount !== null && amount !== lastAmount) setLastAmount(amount);

  return (
    <section aria-labelledby="hero-title" className="on-dark relative overflow-hidden bg-amana text-offwhite">
      {/* Zellige eight-pointed stars, the brand pattern for dark green surfaces (VISUAL_IDENTITY §6). */}
      <div className="zellige pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto grid max-w-content grid-cols-[minmax(0,1fr)] items-center gap-2xl px-sm pb-3xl pt-2xl md:grid-cols-[1.15fr_1fr] md:px-md md:pb-4xl md:pt-3xl">
        <div className="flex flex-col items-start">
          <h1 id="hero-title" className="font-hero max-w-[18ch] text-balance text-h1 text-offwhite md:max-w-none md:text-hero">
            {t('landing.hero.title')}
          </h1>
          <p className="mt-md max-w-[46ch] text-lead text-offwhite/80">{t('landing.hero.body')}</p>
          <SendSentence
            value={value}
            onChange={setValue}
            onCommit={() => amount !== null && setValue(formatPlain(amount))}
            invalid={value.trim() !== '' && amount === null}
          />
          <ButtonLink to="/sign-in" variant="gold" className="mt-xl min-h-12 px-lg">
            {t('landing.hero.cta')}
          </ButtonLink>
        </div>
        <PhoneReview amount={lastAmount} />
      </div>
    </section>
  );
}

interface SendSentenceProps {
  value: string;
  onChange: (value: string) => void;
  onCommit: () => void;
  invalid: boolean;
}

/**
 * "Vous envoyez [4 500,00] DA à Karim M. ✓ Vérifié": the send step as one sentence. The amount is a
 * real input that drives the phone next to it; the recipient appears once after load, the way the app
 * shows who receives the money before anything leaves. Nothing is ever sent from here.
 */
function SendSentence({ value, onChange, onCommit, invalid }: SendSentenceProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const titleId = useId();
  const inputId = useId();
  const hintId = useId();
  const [resolved, setResolved] = useState(prefersReducedMotion);

  useEffect(() => {
    if (resolved) return;
    const timer = window.setTimeout(() => setResolved(true), RESOLVE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [resolved]);

  return (
    <section aria-labelledby={titleId} className="mt-xl w-full border-y border-amana-700 py-md">
      <h2 id={titleId} className="sr-only">
        {t('landing.widget.title')}
      </h2>
      <p className="flex flex-wrap items-baseline gap-x-sm gap-y-xs text-h3 text-offwhite">
        <label htmlFor={inputId}>{t('landing.widget.label')}</label>
        <span className="inline-flex items-baseline gap-xs border-b-2 border-gold pb-0.5 transition-colors focus-within:border-offwhite">
          <input
            id={inputId}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onBlur={onCommit}
            inputMode="decimal"
            autoComplete="off"
            dir="ltr"
            size={1}
            aria-invalid={invalid}
            aria-describedby={invalid ? hintId : undefined}
            style={{ width: `${Math.max(value.length, 4)}ch` }}
            className="rounded-sm bg-transparent font-mono font-medium tabular-nums text-offwhite"
          />
          <span className="font-mono text-offwhite/70">{currencySymbol(language)}</span>
        </span>
        <span>{t('landing.widget.to')}</span>
        <span
          className={`inline-flex items-center gap-xs transition-[opacity,transform] duration-300 ease-soft ${
            resolved ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
          }`}
        >
          <span className="font-medium">{t('landing.preview.name')}</span>
          <VerifiedBadge />
        </span>
      </p>
      {invalid && (
        <p id={hintId} className="mt-xs flex items-center gap-xs text-small text-offwhite">
          <Info aria-hidden className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          {t('landing.widget.invalid')}
        </p>
      )}
    </section>
  );
}

/**
 * The app's "review before sending" screen in a phone, built from the app's own words. It follows the
 * amount typed in the hero sentence. Decorative for assistive tech: the sentence carries the content.
 */
function PhoneReview({ amount }: { amount: number }) {
  const { t } = useTranslation();
  const name = t('landing.preview.name');
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-[420px] pt-lg">
      <div className="absolute inset-x-0 bottom-2xl top-0 rounded-arch bg-amana-700" />
      <div className="relative mx-auto w-[300px] rounded-[44px] bg-ink p-[10px] shadow-float">
        <div className="flex h-[600px] flex-col overflow-hidden rounded-[34px] bg-white text-ink">
          <div dir="ltr" className="flex items-center justify-between px-md pb-xs pt-sm text-caption font-medium">
            <span>14:32</span>
            <span className="flex items-center gap-1">
              <Signal className="h-3.5 w-3.5" strokeWidth={2} />
              <Wifi className="h-3.5 w-3.5" strokeWidth={2} />
              <BatteryFull className="h-4 w-4" strokeWidth={2} />
            </span>
          </div>
          <div className="flex items-center gap-xs px-md py-xs">
            <DirectionalIcon icon={ArrowLeft} className="h-5 w-5 text-slate" />
            <span className="text-small font-medium">{t('send.title')}</span>
          </div>
          <div className="px-md pt-xs">
            <div className="flex gap-1">
              {[true, true, true, false].map((done, index) => (
                <span key={index} className={`h-1 flex-1 rounded-full ${done ? 'bg-action' : 'bg-line'}`} />
              ))}
            </div>
            <span className="mt-1 block text-caption text-slate">{t('send.steps.review')}</span>
          </div>
          <div className="flex flex-1 flex-col gap-sm px-md pt-md">
            <span className="text-h3 font-medium">{t('send.review.title')}</span>
            <div className="flex flex-col rounded-card bg-ivory px-sm">
              <div className="flex flex-col gap-xs py-sm">
                <span className="text-caption text-slate">{t('send.review.to')}</span>
                <div className="flex items-center gap-xs">
                  <Initials name={name} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-small font-medium">{name}</span>
                    <bdi dir="ltr" className="text-caption text-slate">
                      {RECIPIENT_PHONE}
                    </bdi>
                  </span>
                  <VerifiedBadge />
                </div>
              </div>
              <div className="flex flex-col gap-1 border-t border-line py-sm">
                <span className="text-caption text-slate">{t('send.review.amount')}</span>
                <Amount value={amount} className="text-h2 font-medium text-ink" />
              </div>
              <div className="flex flex-col gap-1 border-t border-line py-sm">
                <span className="text-caption text-slate">{t('send.review.note')}</span>
                <span className="text-small">{t('landing.phone.note')}</span>
              </div>
            </div>
            <p className="flex gap-xs text-caption text-slate">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              {t('send.review.notice')}
            </p>
          </div>
          <div className="p-md">
            <span className="flex h-11 items-center justify-center rounded bg-action text-small font-medium text-white">
              {t('send.review.confirm')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Sections -------------------------------------------------------------------------------------

function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="max-w-[22ch] text-balance text-h2 font-medium text-ink md:text-section">
      {children}
    </h2>
  );
}

const STEPS = ['phone', 'secure', 'send'] as const;

function Steps() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="steps-title" className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-content flex-col gap-2xl px-sm py-3xl md:px-md md:py-4xl">
        <SectionTitle id="steps-title">{t('landing.steps.title')}</SectionTitle>
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-xl md:grid-cols-3 md:gap-lg">
          {STEPS.map((step, index) => (
            <li key={step} className="flex flex-col gap-md">
              <StepScreen step={step} />
              <div className="flex flex-col gap-xs">
                <h3 className="flex items-baseline gap-sm text-h3 font-medium text-ink">
                  <span aria-hidden className="tabular-nums text-action">
                    {index + 1}
                  </span>
                  {t(`landing.steps.${step}.title`)}
                </h3>
                <p className="max-w-[40ch] text-body text-slate">{t(`landing.steps.${step}.body`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** A fragment of the real screen for each step, in the app's own words. */
function StepScreen({ step }: { step: (typeof STEPS)[number] }) {
  const { t } = useTranslation();
  const name = t('landing.preview.name');
  return (
    <div aria-hidden className="flex h-[200px] flex-col justify-center gap-sm rounded-card border border-line bg-ivory p-md">
      {step === 'phone' && (
        <>
          <div className="flex flex-col gap-1">
            <span className="text-caption text-slate">{t('landing.steps.phone.field')}</span>
            <bdi dir="ltr" className="rounded border border-line bg-white px-sm py-xs text-body tabular-nums">
              0661 23 45 67
            </bdi>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-caption text-slate">{t('send.result.challenge.label')}</span>
            <div dir="ltr" className="flex gap-1">
              {['4', '8', '2', '', '', ''].map((digit, index) => (
                <span
                  key={index}
                  className={`flex h-9 w-8 items-center justify-center rounded bg-white text-body font-medium tabular-nums ${
                    index === 3 ? 'border-[1.5px] border-action' : 'border border-line'
                  }`}
                >
                  {digit}
                </span>
              ))}
            </div>
          </div>
        </>
      )}
      {step === 'secure' && (
        <>
          <div className="flex items-center gap-xs rounded border border-line bg-white px-sm py-xs">
            <IdCard className="h-5 w-5 text-slate" strokeWidth={1.5} />
            <span className="flex-1 text-small">{t('landing.steps.secure.id')}</span>
            <Check className="h-4 w-4 text-verified" strokeWidth={2} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-caption text-slate">{t('send.pin.label')}</span>
            <div dir="ltr" className="flex gap-1">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <span key={index} className="flex h-9 w-8 items-center justify-center rounded border border-line bg-white">
                  <span className="h-2 w-2 rounded-full bg-ink" />
                </span>
              ))}
            </div>
          </div>
        </>
      )}
      {step === 'send' && (
        <>
          <div className="flex items-center gap-xs rounded border border-line bg-white p-xs">
            <Initials name={name} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-small font-medium">{name}</span>
              <bdi dir="ltr" className="text-caption text-slate">
                {RECIPIENT_PHONE}
              </bdi>
            </span>
            <VerifiedBadge />
          </div>
          <div className="flex items-baseline justify-between gap-xs px-xs">
            <span className="text-caption text-slate">{t('send.review.amount')}</span>
            <Amount value={DEFAULT_AMOUNT} className="text-h3 font-medium text-ink" />
          </div>
        </>
      )}
    </div>
  );
}

const PROTECTIONS: { id: 'verified' | 'pin' | 'review'; icon: LucideIcon }[] = [
  { id: 'verified', icon: ShieldCheck },
  { id: 'pin', icon: Lock },
  { id: 'review', icon: ScanEye },
];

/** What happens to one payment, in order: the path every payment takes (sample times). */
const JOURNEY: { key: string; time: string }[] = [
  { key: 'landing.journey.amount', time: '14:31' },
  { key: 'send.recipient.verified', time: '14:31' },
  { key: 'landing.journey.pin', time: '14:32' },
  { key: 'landing.journey.checked', time: '14:32' },
  { key: 'send.result.completed.title', time: '14:32' },
];

function Protection() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="protection-title" className="bg-ivory">
      <div className="mx-auto grid max-w-content grid-cols-[minmax(0,1fr)] items-center gap-2xl px-sm py-3xl md:grid-cols-2 md:px-md md:py-4xl">
        <div className="flex flex-col gap-xl">
          <div className="flex flex-col gap-sm">
            <SectionTitle id="protection-title">{t('landing.protection.title')}</SectionTitle>
            <p className="max-w-[48ch] text-lead text-slate">{t('landing.protection.body')}</p>
          </div>
          <ul className="flex flex-col gap-lg">
            {PROTECTIONS.map(({ id, icon: Icon }) => (
              <li key={id} className="grid grid-cols-[24px_1fr] gap-sm">
                <Icon aria-hidden className="mt-0.5 h-6 w-6 text-action" strokeWidth={1.5} />
                <div className="flex flex-col gap-1">
                  <h3 className="text-body font-medium text-ink">{t(`landing.protection.${id}.title`)}</h3>
                  <p className="max-w-[52ch] text-body text-slate">{t(`landing.protection.${id}.body`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <Journey />
      </div>
    </section>
  );
}

function Journey() {
  const { t } = useTranslation();
  const titleId = useId();
  return (
    <figure aria-labelledby={titleId} className="rounded-panel border border-line bg-white p-md md:p-lg">
      <figcaption id={titleId} className="flex items-center justify-between gap-sm border-b border-line pb-md">
        <span className="flex flex-col">
          <span className="text-caption text-slate">{t('landing.journey.title')}</span>
          <span className="text-body font-medium text-ink">{t('landing.preview.name')}</span>
        </span>
        <Amount value={DEFAULT_AMOUNT} className="text-h3 font-medium text-ink" />
      </figcaption>
      <ol className="pt-md">
        {JOURNEY.map(({ key, time }, index) => {
          const last = index === JOURNEY.length - 1;
          return (
            <li key={key} className="relative grid grid-cols-[28px_1fr_auto] items-start gap-sm pb-md last:pb-0">
              {!last && <span aria-hidden className="absolute bottom-0 start-[13px] top-7 w-px bg-line" />}
              <span
                className={`relative flex h-7 w-7 items-center justify-center rounded-full ${
                  last ? 'bg-verified text-white' : 'bg-verified-bg text-verified'
                }`}
              >
                {last ? (
                  <ShieldCheck aria-hidden className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Check aria-hidden className="h-4 w-4" strokeWidth={2} />
                )}
              </span>
              <span className={`pt-0.5 text-body ${last ? 'font-medium text-ink' : 'text-ink'}`}>{t(key)}</span>
              <span dir="ltr" className="pt-1 text-small tabular-nums text-slate">
                {time}
              </span>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

/**
 * What AmanaPay does. `available` reflects what this web app ships today: flip it as each flow
 * launches, so the page never promises something users cannot do yet.
 */
const FEATURES: { id: string; icon: LucideIcon; available: boolean }[] = [
  { id: 'send', icon: Send, available: true },
  { id: 'pay', icon: QrCode, available: false },
  { id: 'invoices', icon: FileText, available: false },
  { id: 'deposit', icon: Wallet, available: false },
  { id: 'withdraw', icon: Landmark, available: false },
  { id: 'disputes', icon: MessageSquareWarning, available: false },
];

/** Sample history in the app's own row format: sign, counterparty, status and date on every row. */
const SAMPLE_HISTORY: Transaction[] = [
  {
    id: 'sample-1',
    type: 'P2P_TRANSFER',
    direction: 'OUT',
    amount: 450000,
    currency: 'DZD',
    status: 'COMPLETED',
    failure_code: null,
    counterparty: { display_name: 'Karim M.', phone_masked: RECIPIENT_PHONE },
    created_at: '2026-12-14T13:32:00Z',
  },
  {
    id: 'sample-2',
    type: 'P2P_TRANSFER',
    direction: 'IN',
    amount: 120000,
    currency: 'DZD',
    status: 'COMPLETED',
    failure_code: null,
    counterparty: { display_name: 'Amina B.', phone_masked: '+2136****14' },
    created_at: '2026-12-12T18:05:00Z',
  },
  {
    id: 'sample-3',
    type: 'P2P_TRANSFER',
    direction: 'OUT',
    amount: 2500000,
    currency: 'DZD',
    status: 'ON_HOLD',
    failure_code: null,
    counterparty: { display_name: 'Yacine T.', phone_masked: '+2135****02' },
    created_at: '2026-12-10T09:47:00Z',
  },
];

function Features() {
  const { t } = useTranslation();
  const available = FEATURES.filter((feature) => feature.available);
  const soon = FEATURES.filter((feature) => !feature.available);
  return (
    <section aria-labelledby="features-title" className="bg-white">
      <div className="mx-auto flex max-w-content flex-col gap-2xl px-sm py-3xl md:px-md md:py-4xl">
        <SectionTitle id="features-title">{t('landing.features.title')}</SectionTitle>
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-2xl md:grid-cols-[7fr_5fr]">
          <div className="flex flex-col gap-md">
            <h3 id="features-available" className="text-body font-medium text-slate">
              {t('landing.features.available')}
            </h3>
            <ul aria-labelledby="features-available" className="flex flex-col gap-lg">
              {available.map(({ id, icon: Icon }) => (
                <li key={id} data-testid={`feature-${id}`} className="flex flex-col gap-md">
                  <div className="flex flex-col gap-xs">
                    <Icon aria-hidden className="mb-xs h-6 w-6 text-action" strokeWidth={1.5} />
                    <h4 className="text-h2 font-medium text-ink">{t(`landing.features.${id}.title`)}</h4>
                    <p className="max-w-[44ch] text-lead text-slate">{t(`landing.features.${id}.body`)}</p>
                  </div>
                  {id === 'send' && (
                    <div className="rounded-panel border border-line bg-white px-md py-xs" aria-hidden>
                      <ul className="divide-y divide-line">
                        {SAMPLE_HISTORY.map((transaction) => (
                          <TransactionRow key={transaction.id} transaction={transaction} />
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-md">
            <h3 id="features-soon" className="text-body font-medium text-slate">
              {t('landing.features.soon')}
            </h3>
            <ul aria-labelledby="features-soon" className="flex flex-col gap-lg">
              {soon.map(({ id, icon: Icon }) => (
                <li key={id} data-testid={`feature-${id}`} className="grid grid-cols-[20px_1fr] gap-sm">
                  <Icon aria-hidden className="mt-1 h-5 w-5 text-slate" strokeWidth={1.5} />
                  <div className="flex flex-col">
                    <h4 className="text-body font-medium text-ink">{t(`landing.features.${id}.title`)}</h4>
                    <p className="text-small text-slate">{t(`landing.features.${id}.body`)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

const FAQ = ['needs', 'who', 'pin', 'checks', 'languages'] as const;

function Faq() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="faq-title" className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-content grid-cols-[minmax(0,1fr)] gap-xl px-sm py-3xl md:grid-cols-[5fr_7fr] md:gap-2xl md:px-md md:py-4xl">
        <SectionTitle id="faq-title">{t('landing.faq.title')}</SectionTitle>
        <div className="border-t border-line">
          {FAQ.map((id) => (
            <details key={id} className="group border-b border-line">
              <summary className="flex min-h-touch cursor-pointer list-none items-center justify-between gap-md py-md text-body font-medium text-ink transition-colors hover:text-action [&::-webkit-details-marker]:hidden">
                {t(`landing.faq.${id}.q`)}
                <ChevronDown
                  aria-hidden
                  className="h-5 w-5 shrink-0 text-slate transition-transform duration-200 ease-soft group-open:rotate-180"
                  strokeWidth={1.5}
                />
              </summary>
              <p className="max-w-[60ch] pb-md text-body text-slate">{t(`landing.faq.${id}.a`)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Closing() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="closing-title" className="on-dark relative overflow-hidden bg-amana text-offwhite">
      <div className="zellige pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto flex max-w-content flex-col items-start gap-lg px-sm py-3xl md:flex-row md:items-end md:justify-between md:px-md md:py-4xl">
        <div className="flex flex-col gap-sm">
          <h2 id="closing-title" className="max-w-[16ch] text-balance text-h2 font-medium text-offwhite md:text-section">
            {t('landing.closing.title')}
          </h2>
          <p className="text-lead text-offwhite/80">{t('landing.closing.body')}</p>
        </div>
        <ButtonLink to="/sign-in" variant="gold" className="min-h-12 shrink-0 px-lg">
          {t('landing.closing.cta')}
        </ButtonLink>
      </div>
    </section>
  );
}

function LandingFooter() {
  const { t } = useTranslation();
  return (
    <footer className="on-dark relative bg-amana text-offwhite">
      <div className="relative mx-auto flex max-w-content flex-col gap-lg border-t border-amana-700 px-sm py-xl md:px-md">
        <div className="flex flex-col justify-between gap-md sm:flex-row sm:items-center">
          <div className="flex flex-col items-start gap-xs">
            <Logo height={32} />
            <p className="text-small text-offwhite/80">{t('landing.footer.about')}</p>
          </div>
          <LanguageSelect tone="dark" />
        </div>
        <p className="text-caption text-offwhite/80">
          {t('landing.footer.rights', { year: new Date().getFullYear() })}
        </p>
      </div>
    </footer>
  );
}
