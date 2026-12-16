import type { Wilaya } from '@/api/types';

/** The 58 wilayas, spelled as the backend returns them (ASCII, see backend app/domain/wilayas.py). */
export const WILAYAS: Wilaya[] = [
  'Adrar', 'Chlef', 'Laghouat', 'Oum El Bouaghi', 'Batna', 'Bejaia', 'Biskra', 'Bechar', 'Blida', 'Bouira',
  'Tamanrasset', 'Tebessa', 'Tlemcen', 'Tiaret', 'Tizi Ouzou', 'Alger', 'Djelfa', 'Jijel', 'Setif', 'Saida',
  'Skikda', 'Sidi Bel Abbes', 'Annaba', 'Guelma', 'Constantine', 'Medea', 'Mostaganem', "M'Sila", 'Mascara',
  'Ouargla', 'Oran', 'El Bayadh', 'Illizi', 'Bordj Bou Arreridj', 'Boumerdes', 'El Tarf', 'Tindouf',
  'Tissemsilt', 'El Oued', 'Khenchela', 'Souk Ahras', 'Tipaza', 'Mila', 'Ain Defla', 'Naama',
  'Ain Temouchent', 'Ghardaia', 'Relizane', 'Timimoun', 'Bordj Badji Mokhtar', 'Ouled Djellal',
  'Beni Abbes', 'In Salah', 'In Guezzam', 'Touggourt', 'Djanet', "El M'Ghair", 'El Meniaa',
].map((name, i) => ({ code: String(i + 1).padStart(2, '0'), name }));

/** A few bank codes from bank-code.txt (the backend loads the full file). */
export const BANKS = [
  { code: '001', name: "Banque Nationale d'Algérie" },
  { code: '002', name: "Banque Extérieure d'Algérie" },
  { code: '003', name: "Banque de l'Agriculture et du Développement Rural" },
  { code: '004', name: "Crédit Populaire d'Algérie" },
  { code: '005', name: "Caisse Nationale d'Épargne et de Prévoyance Banque" },
  { code: '006', name: 'Banque de Développement Local' },
  { code: '007', name: 'Algérie Poste' },
];

/** Codes that always succeed / fail in the mocks. */
export const MOCK_OTP_CODE = '123456';
export const MOCK_EXPIRED_OTP_CODE = '000000';
export const MOCK_PIN = '482613';

/**
 * Demo phone numbers (type them as 05xx/06xx… in the UI). See README "Mock scenarios".
 */
export const MOCK_PHONES = {
  /** Signed-in demo user, ready to pay. PIN 482613. */
  demo: '+213555123456',
  /** PIN set, identification form missing → next_step complete_kyc. */
  needsKyc: '+213550000002',
  /** OTP request answers 429 rate_limited. */
  rateLimited: '+213550999999',
  // Recipients
  completed: '+213661234567',
  onHold: '+213662000001',
  challenge: '+213663000002',
  declined: '+213664000003',
  recipientLimit: '+213665000004',
  cannotReceive: '+213666000005',
  dailyLimit: '+213667000006',
} as const;

/** Any other valid number signs up a new user (next_step set_pin, then complete_kyc). */
