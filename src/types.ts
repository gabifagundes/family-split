export type ParticipationMode = 'with_kids' | 'adult_only' | 'out';

export type BillCategory =
  | 'alimentacao'
  | 'hospedagem'
  | 'transporte'
  | 'lazer'
  | 'saude'
  | 'casa'
  | 'outros'
  | 'acerto';

export type BillType = 'expense' | 'settlement';

export type FamilyRole = 'admin' | 'member';

export type LanguageCode = 'pt' | 'en' | 'de';

export const LANGUAGE_OPTIONS: { value: LanguageCode; label: string; shortLabel: string; htmlLang: string }[] = [
  { value: 'pt', label: 'Português', shortLabel: 'PT', htmlLang: 'pt-BR' },
  { value: 'en', label: 'English', shortLabel: 'EN', htmlLang: 'en' },
  { value: 'de', label: 'Deutsch', shortLabel: 'DE', htmlLang: 'de' },
];

export function isLanguageCode(value: unknown): value is LanguageCode {
  return value === 'pt' || value === 'en' || value === 'de';
}

export interface Family {
  id: string;
  name: string;
  adultName: string;
  kidsCount: number;
  ownerUid: string;
  role: FamilyRole;
  active: boolean;
  language: LanguageCode;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface Bill {
  id: string;
  title: string;
  category: BillCategory;
  amountCents: number;
  type: BillType;
  paidByFamilyId: string;
  toFamilyId: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  participants: Record<string, ParticipationMode>;
  sharesByFamily: Record<string, number>;
  notes: string;
  createdByUid: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface FamilyBalance {
  family: Family;
  paidCents: number;
  owedCents: number;
  settlementsSentCents: number;
  settlementsReceivedCents: number;
  netCents: number; // > 0 recebe, < 0 paga
  peopleCount: number;
}

export interface SuggestedTransfer {
  fromFamilyId: string;
  fromFamilyName: string;
  toFamilyId: string;
  toFamilyName: string;
  amountCents: number;
}

export interface MonthlySpending {
  monthKey: string;
  label: string;
  totalBRL: number;
  totalCents: number;
  familyShareBRL: number;
  familyShareCents: number;
  count: number;
}

export const EXPENSE_CATEGORIES: { value: Exclude<BillCategory, 'acerto'>; label: string }[] = [
  { value: 'alimentacao', label: 'Alimentação' },
  { value: 'hospedagem', label: 'Hospedagem' },
  { value: 'transporte', label: 'Transporte' },
  { value: 'lazer', label: 'Lazer' },
  { value: 'saude', label: 'Saúde' },
  { value: 'casa', label: 'Casa' },
  { value: 'outros', label: 'Outros' },
];

export const CATEGORY_LABELS: Record<BillCategory, string> = {
  alimentacao: 'Alimentação',
  hospedagem: 'Hospedagem',
  transporte: 'Transporte',
  lazer: 'Lazer',
  saude: 'Saúde',
  casa: 'Casa',
  outros: 'Outros',
  acerto: 'Acerto',
};

export const PARTICIPATION_LABELS: Record<ParticipationMode, string> = {
  with_kids: 'Adulto + crianças',
  adult_only: 'Só o adulto',
  out: 'Fora',
};

// Limites sincronizados com firebase-blueprint.json e firestore.rules
export const FIELD_LIMITS = {
  familyNameMin: 2,
  familyNameMax: 60,
  adultNameMin: 2,
  adultNameMax: 60,
  kidsMin: 0,
  kidsMax: 15,
  billTitleMin: 2,
  billTitleMax: 100,
  notesMax: 500,
  amountMinCents: 1,
  amountMaxCents: 100000000,
  idMax: 128,
} as const;

export const BOOTSTRAPPED_ADMIN_EMAIL = 'gabiipfagundes@gmail.com';
