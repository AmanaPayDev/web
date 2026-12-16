import type { KycLevel1Body } from '@/api/types';
import { toWesternDigits } from '@/lib/digits';

export type KycField = keyof KycLevel1Body;
export type KycForm = Record<KycField, string>;
/** Field → i18n key of the error. */
export type KycErrors = Partial<Record<KycField, string>>;

export const KYC_FIELDS: KycField[] = [
  'first_name',
  'last_name',
  'birth_date',
  'birth_place',
  'nationality',
  'address',
  'home_wilaya',
  'nin',
  'id_document_number',
  'id_issue_date',
  'id_expiry_date',
  'id_issue_place',
];

export const EMPTY_KYC_FORM: KycForm = {
  first_name: '',
  last_name: '',
  birth_date: '',
  birth_place: '',
  nationality: 'DZ',
  address: '',
  home_wilaya: '',
  nin: '',
  id_document_number: '',
  id_issue_date: '',
  id_expiry_date: '',
  id_issue_place: '',
};

/** Normalises what the user typed into the request body. */
export function toKycBody(form: KycForm): KycLevel1Body {
  const trimmed = Object.fromEntries(KYC_FIELDS.map((f) => [f, form[f].trim()])) as KycForm;
  return {
    ...trimmed,
    nationality: trimmed.nationality.toUpperCase(),
    nin: toWesternDigits(trimmed.nin).replace(/\s/g, ''),
  };
}

/**
 * Client-side checks of the identification form (Instruction 06-2025 Annex I fields). The server
 * stays the authority. `today` is YYYY-MM-DD in Africa/Algiers; ISO dates compare as strings.
 * Note: no minimum age is enforced here; that is a compliance decision for the backend/team.
 */
export function validateKyc(form: KycForm, today: string): KycErrors {
  const body = toKycBody(form);
  const errors: KycErrors = {};
  for (const field of KYC_FIELDS) {
    if (!body[field]) errors[field] = 'auth.kyc.errors.required';
  }
  if (body.nin && !/^\d{18}$/.test(body.nin)) errors.nin = 'auth.kyc.errors.nin';
  if (body.nationality && !/^[A-Z]{2}$/.test(body.nationality)) errors.nationality = 'auth.kyc.errors.nationality';
  if (body.birth_date && body.birth_date >= today) errors.birth_date = 'auth.kyc.errors.birthDateFuture';
  if (body.id_issue_date && body.id_issue_date > today) errors.id_issue_date = 'auth.kyc.errors.issueDateFuture';
  if (body.id_expiry_date) {
    if (body.id_issue_date && body.id_expiry_date <= body.id_issue_date) {
      errors.id_expiry_date = 'auth.kyc.errors.expiryBeforeIssue';
    } else if (body.id_expiry_date < today) {
      errors.id_expiry_date = 'auth.kyc.errors.expired';
    }
  }
  return errors;
}
