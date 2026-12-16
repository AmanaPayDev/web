import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render';

describe('Sign in', () => {
  it('redirects signed-out users to sign-in', async () => {
    renderApp('/home', { signedInAs: null });
    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });

  it('phone → OTP (otp_invalid shows attempts) → home', async () => {
    const { user } = renderApp('/sign-in', { signedInAs: null });
    await user.type(await screen.findByLabelText('Numéro de mobile'), '0555 12 34 56');
    await user.click(screen.getByRole('button', { name: 'Recevoir le code' }));

    expect(await screen.findByRole('heading', { name: 'Entrez le code reçu' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Renvoyer le code dans 1:00|Renvoyer le code dans 0:5\d/ })).toBeDisabled();

    await user.type(screen.getByLabelText('Code de vérification'), '999999');
    await user.click(screen.getByRole('button', { name: 'Valider' }));
    expect(await screen.findByText("Ce code n'est pas le bon. Tentatives restantes : 2.")).toBeInTheDocument();

    await user.type(screen.getByLabelText('Code de vérification'), '123456');
    await user.click(screen.getByRole('button', { name: 'Valider' }));
    expect(await screen.findByRole('heading', { name: 'Bonjour Amina' })).toBeInTheDocument();
  });

  it('validates the phone format before calling the API', async () => {
    const { user } = renderApp('/sign-in', { signedInAs: null });
    await user.type(await screen.findByLabelText('Numéro de mobile'), '0412');
    await user.click(screen.getByRole('button', { name: 'Recevoir le code' }));
    expect(await screen.findByText(/Entrez un numéro de mobile algérien valide/)).toBeInTheDocument();
  });

  it('new user: next_step set_pin, then the identification form', async () => {
    const { user } = renderApp('/sign-in', { signedInAs: null });
    await user.type(await screen.findByLabelText('Numéro de mobile'), '0770 11 22 33');
    await user.click(screen.getByRole('button', { name: 'Recevoir le code' }));
    await user.type(await screen.findByLabelText('Code de vérification'), '123456');
    await user.click(screen.getByRole('button', { name: 'Valider' }));

    expect(await screen.findByRole('heading', { name: 'Créez votre code de paiement' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Code de paiement'), '123456');
    await user.type(screen.getByLabelText('Confirmez le code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le code' }));
    expect(await screen.findByText(/trop simple à deviner/)).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Code de paiement'));
    await user.clear(screen.getByLabelText('Confirmez le code'));
    await user.type(screen.getByLabelText('Code de paiement'), '482613');
    await user.type(screen.getByLabelText('Confirmez le code'), '482613');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le code' }));

    expect(await screen.findByRole('heading', { name: "Vos informations d'identité" })).toBeInTheDocument();
  });
});
