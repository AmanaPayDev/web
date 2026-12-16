import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render';

describe('Landing page', () => {
  it('is public: renders for signed-out visitors without redirecting to sign-in', async () => {
    const { router } = renderApp('/', { signedInAs: null });
    expect(await screen.findByRole('heading', { level: 1, name: 'Vos dinars arrivent à la bonne personne' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('sends new visitors to sign-up and returning users to their dashboard', async () => {
    renderApp('/', { signedInAs: null });
    const hero = (await screen.findByRole('heading', { level: 1 })).closest('section');
    expect(hero).not.toBeNull();
    const heroScope = within(hero as HTMLElement);
    expect(heroScope.getByRole('link', { name: 'Créer mon compte' })).toHaveAttribute('href', '/sign-in');
    // Sign-in is a quiet link in the header, not a second hero action.
    expect(heroScope.queryByRole('link', { name: 'Se connecter' })).toBeNull();
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: 'Se connecter' })).toHaveAttribute('href', '/home');
  });

  it('signs a returning user straight into the dashboard', async () => {
    const { user } = renderApp('/'); // demo user with a live session
    const header = await screen.findByRole('banner');
    await user.click(within(header).getByRole('link', { name: 'Se connecter' }));
    expect(await screen.findByRole('heading', { name: 'Bonjour Amina' })).toBeInTheDocument();
  });

  it('lists every feature that is not live yet under "coming soon"', async () => {
    renderApp('/', { signedInAs: null });
    const available = await screen.findByRole('list', { name: "Disponible aujourd'hui" });
    const soon = screen.getByRole('list', { name: 'Bientôt' });
    expect(within(available).getByTestId('feature-send')).toBeInTheDocument();
    for (const id of ['pay', 'invoices', 'deposit', 'withdraw', 'disputes']) {
      expect(within(soon).getByTestId(`feature-${id}`)).toBeInTheDocument();
    }
  });

  it('lets visitors try the send card without sending anything', async () => {
    const { user } = renderApp('/', { signedInAs: null });
    const card = await screen.findByRole('region', { name: 'Essayez un envoi' });
    const amount = within(card).getByLabelText('Vous envoyez');
    expect(amount).toHaveValue('4\u202f500,00');

    await user.clear(amount);
    await user.type(amount, 'abc');
    expect(amount).toHaveAttribute('aria-invalid', 'true');
    expect(within(card).getByText('Entrez un montant valide')).toBeInTheDocument();

    await user.clear(amount);
    await user.type(amount, '12500');
    await user.tab();
    expect(amount).toHaveValue('12\u202f500,00');
    // The phone's review screen next to the sentence follows the typed amount.
    expect(screen.getAllByText(/^12\s500,00\sDA$/).length).toBeGreaterThan(0);
    expect(amount).toHaveAttribute('aria-invalid', 'false');
    // The recipient appears once after load: who receives the money, before anything is sent.
    expect(await within(card).findByText('Karim M.')).toBeInTheDocument();
    expect(within(card).getByText('Vérifié')).toBeInTheDocument();
  });

  it('switches to Arabic (RTL) from the header', async () => {
    const { user } = renderApp('/', { signedInAs: null });
    const header = await screen.findByRole('banner');
    await user.selectOptions(within(header).getByRole('combobox'), 'ar');
    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));
    expect(await screen.findByRole('heading', { level: 1, name: 'دنانيرك تصل إلى الشخص الصحيح' })).toBeInTheDocument();
  });
});
