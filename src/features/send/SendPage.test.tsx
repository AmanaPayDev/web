import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { MOCK_PHONES } from '@/mocks/data';
import { getDb } from '@/mocks/db';
import { server } from '@/mocks/node';
import { renderApp } from '@/test/render';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type User = ReturnType<typeof renderApp>['user'];

async function chooseRecipient(user: User, phone: string, name: string) {
  await user.type(await screen.findByLabelText('Numéro de mobile du bénéficiaire'), phone);
  await user.click(screen.getByRole('button', { name: 'Rechercher' }));
  expect(await screen.findByText(name)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Continuer' }));
}

async function enterAmount(user: User, amount: string) {
  await user.type(await screen.findByLabelText('Montant en dinars'), amount);
  await user.click(screen.getByRole('button', { name: 'Continuer' }));
}

async function confirmWithPin(user: User, pin = '482613') {
  await user.click(await screen.findByRole('button', { name: 'Confirmer le paiement' }));
  await user.type(await screen.findByLabelText('Code de paiement'), pin);
  await user.click(screen.getByRole('button', { name: 'Payer' }));
}

describe('Send flow (against MSW)', () => {
  it('happy path: lookup, amount, review, PIN, completed', async () => {
    const seen: { key: string | null; auth: string | null; client: string | null }[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.endsWith('/v1/transfers')) {
        seen.push({
          key: request.headers.get('Idempotency-Key'),
          auth: request.headers.get('X-Payment-Auth'),
          client: request.headers.get('X-AmanaPay-Client'),
        });
      }
    });
    const { user } = renderApp('/send');
    const before = getDb().users[MOCK_PHONES.demo]!.balance;

    await chooseRecipient(user, '0661 23 45 67', 'Karim M.');
    await enterAmount(user, '400');
    // exact text: no-break space before the currency
    expect((await screen.findByTestId('review-amount')).textContent).toBe('400,00\u00A0DA');
    await confirmWithPin(user);

    expect(await screen.findByRole('heading', { name: 'Paiement envoyé' })).toBeInTheDocument();
    expect(screen.getByTestId('send-outcome')).toHaveTextContent('Karim M.');

    expect(seen).toHaveLength(1);
    expect(seen[0]!.key).toMatch(UUID);
    expect(seen[0]!.auth).toMatch(/^pat_/);
    expect(seen[0]!.client).toBe('web');
    expect(getDb().users[MOCK_PHONES.demo]!.balance).toBe(before - 40000);
    server.events.removeAllListeners();
  });

  it('shows the verified badge next to the recipient name', async () => {
    const { user } = renderApp('/send');
    await user.type(await screen.findByLabelText('Numéro de mobile du bénéficiaire'), '0661234567');
    await user.click(screen.getByRole('button', { name: 'Rechercher' }));
    expect(await screen.findByText('Vérifié')).toBeInTheDocument();
  });

  it('ON_HOLD: tells the user calmly that the payment is under review', async () => {
    const { user } = renderApp('/send');
    await chooseRecipient(user, '0662 00 00 01', 'Sofiane R.');
    await enterAmount(user, '1250,50');
    await confirmWithPin(user);

    const outcome = await screen.findByTestId('send-outcome');
    expect(within(outcome).getByRole('heading', { name: 'Paiement en cours de vérification' })).toBeInTheDocument();
    expect(outcome).toHaveTextContent('Vous n\'avez rien à faire');
    expect(outcome).not.toHaveTextContent(/fraude|score/i);
  });

  it('CHALLENGE_REQUIRED: confirms identity with an SMS code, then completes', async () => {
    const { user } = renderApp('/send');
    await chooseRecipient(user, '0663 00 00 02', 'Nadia K.');
    await enterAmount(user, '100');
    await confirmWithPin(user);

    expect(await screen.findByRole('heading', { name: 'Confirmez votre identité' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Recevoir le code' }));
    await user.type(await screen.findByLabelText('Code reçu par SMS'), '123456');
    await user.click(screen.getByRole('button', { name: 'Confirmer le paiement' }));
    expect(await screen.findByRole('heading', { name: 'Paiement envoyé' })).toBeInTheDocument();
  });

  it('FAILED/declined: a calm message with a next step, no reason given', async () => {
    const { user } = renderApp('/send');
    await chooseRecipient(user, '0664 00 00 03', 'Yacine T.');
    await enterAmount(user, '100');
    await confirmWithPin(user);

    const outcome = await screen.findByTestId('send-outcome');
    expect(within(outcome).getByRole('heading', { name: "Le paiement n'a pas abouti" })).toBeInTheDocument();
    expect(outcome).toHaveTextContent('aucun montant n\'a été débité');
    expect(within(outcome).getByRole('link', { name: "Retour à l'accueil" })).toBeInTheDocument();
  });

  it('warns before submitting an amount above the remaining daily limit', async () => {
    const { user } = renderApp('/send');
    await chooseRecipient(user, '0661 23 45 67', 'Karim M.');
    // demo user: limit 50 000 DA, already sent 12 500 DA → 37 500 DA left
    await enterAmount(user, '40000');
    expect(await screen.findByText(/dépasse ce que vous pouvez encore envoyer aujourd'hui/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: "Vérifiez avant d'envoyer" })).not.toBeInTheDocument();
  });

  it('daily_limit_reached from the server is explained with a next step', async () => {
    const { user } = renderApp('/send');
    await chooseRecipient(user, '0667 00 00 06', 'Rania D.');
    await enterAmount(user, '100');
    await confirmWithPin(user);
    expect(await screen.findByText(/plafond d'envoi pour aujourd'hui/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Modifier le montant' })).toBeInTheDocument();
  });

  it('wrong PIN shows the attempts left', async () => {
    const { user } = renderApp('/send');
    await chooseRecipient(user, '0661 23 45 67', 'Karim M.');
    await enterAmount(user, '10');
    await confirmWithPin(user, '111222');
    expect(await screen.findByText('Code de paiement incorrect. Tentatives restantes : 4.')).toBeInTheDocument();
  });

  it('retries an interrupted transfer with the same Idempotency-Key', async () => {
    const keys: (string | null)[] = [];
    server.use(
      http.post('*/v1/transfers', ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'));
        if (keys.length === 1) return HttpResponse.error();
        return undefined; // fall through to the default mock
      }),
    );
    const { user } = renderApp('/send');
    await chooseRecipient(user, '0661 23 45 67', 'Karim M.');
    await enterAmount(user, '25');
    await confirmWithPin(user);

    expect(await screen.findByRole('heading', { name: 'La connexion a été interrompue' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByRole('heading', { name: 'Paiement envoyé' })).toBeInTheDocument();
    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(UUID);
    expect(keys[1]).toBe(keys[0]);
  });

  it('uses a new Idempotency-Key for a new payment', async () => {
    const { user } = renderApp('/send');
    await chooseRecipient(user, '0661 23 45 67', 'Karim M.');
    await enterAmount(user, '10');
    await confirmWithPin(user);
    await screen.findByRole('heading', { name: 'Paiement envoyé' });
    await user.click(screen.getByRole('button', { name: 'Nouveau paiement' }));
    await chooseRecipient(user, '0661 23 45 67', 'Karim M.');
    await enterAmount(user, '10');
    await confirmWithPin(user);
    await screen.findByRole('heading', { name: 'Paiement envoyé' });
    await waitFor(() => expect(Object.keys(getDb().idempotency)).toHaveLength(2));
  });
});
