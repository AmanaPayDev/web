import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Outlet } from 'react-router';
import { isUnauthenticated } from '@/api/client';
import { errorMessage } from '@/api/errors';
import { useMe } from '@/api/hooks';
import type { Me } from '@/api/types';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { PageLoader } from '@/components/Spinner';
import { onboardingPath } from './onboarding';

function MeGate({ children }: { children: (me: Me) => ReactNode }) {
  const { t } = useTranslation();
  const me = useMe();
  if (me.isPending) return <PageLoader />;
  if (me.isError) {
    if (isUnauthenticated(me.error)) return <Navigate to="/sign-in" replace />;
    return (
      <div className="mx-auto flex max-w-form flex-col gap-md px-sm py-2xl">
        <Notice tone="neutral" title={errorMessage(me.error, t)} live />
        <Button onClick={() => void me.refetch()}>{t('common.retry')}</Button>
      </div>
    );
  }
  return <>{children(me.data)}</>;
}

/** Signed in AND onboarded (PIN set, identification form done). */
export function RequireAuth() {
  return (
    <MeGate>
      {(me) => {
        const next = onboardingPath(me);
        return next ? <Navigate to={next} replace /> : <Outlet />;
      }}
    </MeGate>
  );
}

/** Signed in, onboarding may be incomplete (the onboarding pages themselves). */
export function RequireSession({ children }: { children: (me: Me) => ReactNode }) {
  return <MeGate>{children}</MeGate>;
}
