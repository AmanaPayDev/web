import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MOCK_PHONES } from '@/mocks/data';
import { renderApp } from '@/test/render';
import { EMPTY_KYC_FORM, validateKyc } from './kycValidation';

const VALID = {
  ...EMPTY_KYC_FORM,
  first_name: 'Amina',
  last_name: 'Benali',
  birth_date: '1994-03-02',
  birth_place: 'Oran',
  address: '12 rue des Oliviers',
  home_wilaya: 'Oran',
  nin: '123456789012345678',
  id_document_number: 'A1234567',
  id_issue_date: '2021-05-01',
  id_expiry_date: '2031-05-01',
  id_issue_place: 'Oran',
};

describe('validateKyc', () => {
  const today = '2026-12-14';
  it('accepts a complete form', () => {
    expect(validateKyc(VALID, today)).toEqual({});
  });
  it('requires every field', () => {
    const errors = validateKyc(EMPTY_KYC_FORM, today);
    expect(Object.keys(errors)).toHaveLength(11); // nationality defaults to DZ
  });
  it('checks NIN, nationality and dates', () => {
    const errors = validateKyc(
      { ...VALID, nin: '1234', nationality: 'Algeria', birth_date: '2030-01-01', id_expiry_date: '2020-01-01' },
      today,
    );
    expect(errors).toEqual({
      nin: 'auth.kyc.errors.nin',
      nationality: 'auth.kyc.errors.nationality',
      birth_date: 'auth.kyc.errors.birthDateFuture',
      id_expiry_date: 'auth.kyc.errors.expiryBeforeIssue',
    });
    expect(validateKyc({ ...VALID, id_expiry_date: '2025-01-01' }, today).id_expiry_date).toBe('auth.kyc.errors.expired');
  });
});

describe('KYC page', () => {
  it('loads the wilayas and shows client-side errors', async () => {
    const { user } = renderApp('/onboarding/kyc', { signedInAs: MOCK_PHONES.needsKyc });
    expect(await screen.findByRole('option', { name: '31 · Oran' })).toBeInTheDocument();
    const select = screen.getByLabelText('Wilaya de résidence');
    expect(within(select).getAllByRole('option')).toHaveLength(59); // placeholder + 58 wilayas
    await user.click(screen.getByRole('button', { name: 'Valider mes informations' }));
    expect(await screen.findByText('Certains champs sont à compléter ou à corriger.')).toBeInTheDocument();
    expect(screen.getByLabelText('Prénom')).toHaveFocus();
  });
});
