import { z } from 'zod';
import { FIELD_LIMITS } from '../types';
import { TRANSLATIONS, type Translations } from './i18n';
import { parseBRLToCents } from './splitMath';

const ID_PATTERN = /^[a-zA-Z0-9_-]*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function createLoginSchema(v: Translations['validation']) {
  return z.object({
    email: z
      .string()
      .trim()
      .min(1, v.emailRequired)
      .email(v.emailInvalid)
      .max(160, v.emailTooLong),
    password: z.string().min(6, v.passwordMin).max(128, v.passwordTooLong),
  });
}

export const loginSchema = createLoginSchema(TRANSLATIONS.pt.validation);
export type LoginFormValues = z.infer<typeof loginSchema>;

export function createChangePasswordSchema(v: Translations['validation']) {
  return z
    .object({
      currentPassword: z.string().min(6, v.currentPasswordRequired).max(128, v.passwordTooLong),
      newPassword: z.string().min(6, v.newPasswordMin).max(128, v.passwordTooLong),
      confirmPassword: z.string().min(1, v.confirmPasswordRequired),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: v.passwordsMismatch,
      path: ['confirmPassword'],
    })
    .refine((data) => data.newPassword !== data.currentPassword, {
      message: v.passwordSameAsCurrent,
      path: ['newPassword'],
    });
}

export const changePasswordSchema = createChangePasswordSchema(TRANSLATIONS.pt.validation);
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export function createFamilySchema(v: Translations['validation']) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(FIELD_LIMITS.familyNameMin, v.minChars(FIELD_LIMITS.familyNameMin))
      .max(FIELD_LIMITS.familyNameMax, v.maxChars(FIELD_LIMITS.familyNameMax)),
    adultName: z
      .string()
      .trim()
      .min(FIELD_LIMITS.adultNameMin, v.minChars(FIELD_LIMITS.adultNameMin))
      .max(FIELD_LIMITS.adultNameMax, v.maxChars(FIELD_LIMITS.adultNameMax)),
    kidsCount: z
      .number({ message: v.validNumber })
      .int(v.integerNumber)
      .min(FIELD_LIMITS.kidsMin, v.nonNegative)
      .max(FIELD_LIMITS.kidsMax, v.maxKids(FIELD_LIMITS.kidsMax)),
    ownerUid: z
      .string()
      .trim()
      .max(FIELD_LIMITS.idMax, v.uidTooLong)
      .regex(ID_PATTERN, v.uidPattern),
    role: z.enum(['admin', 'member']),
    language: z.enum(['pt', 'en', 'de']),
    active: z.boolean(),
  });
}

export const familySchema = createFamilySchema(TRANSLATIONS.pt.validation);
export type FamilyFormValues = z.infer<typeof familySchema>;

export function createBillSchema(v: Translations['validation']) {
  return z.object({
    title: z
      .string()
      .trim()
      .min(FIELD_LIMITS.billTitleMin, v.titleRequired)
      .max(FIELD_LIMITS.billTitleMax, v.maxChars(FIELD_LIMITS.billTitleMax)),
    category: z.enum([
      'alimentacao',
      'hospedagem',
      'transporte',
      'lazer',
      'saude',
      'casa',
      'outros',
    ]),
    amountText: z
      .string()
      .trim()
      .min(1, v.amountRequired)
      .refine((val) => {
        const cents = parseBRLToCents(val);
        return (
          cents !== null &&
          cents >= FIELD_LIMITS.amountMinCents &&
          cents <= FIELD_LIMITS.amountMaxCents
        );
      }, v.amountRange),
    paidByFamilyId: z.string().min(1, v.payerRequired),
    date: z.string().regex(DATE_PATTERN, v.dateInvalid),
    notes: z.string().trim().max(FIELD_LIMITS.notesMax, v.maxChars(FIELD_LIMITS.notesMax)),
  });
}

export const billSchema = createBillSchema(TRANSLATIONS.pt.validation);
export type BillFormValues = z.infer<typeof billSchema>;

export function createSettlementSchema(v: Translations['validation']) {
  return z
    .object({
      fromFamilyId: z.string().min(1, v.fromFamilyRequired),
      toFamilyId: z.string().min(1, v.toFamilyRequired),
      amountText: z
        .string()
        .trim()
        .min(1, v.amountRequired)
        .refine((val) => {
          const cents = parseBRLToCents(val);
          return (
            cents !== null &&
            cents >= FIELD_LIMITS.amountMinCents &&
            cents <= FIELD_LIMITS.amountMaxCents
          );
        }, v.amountRange),
      date: z.string().regex(DATE_PATTERN, v.dateInvalid),
      notes: z.string().trim().max(FIELD_LIMITS.notesMax, v.maxChars(FIELD_LIMITS.notesMax)),
    })
    .refine((data) => data.fromFamilyId !== data.toFamilyId, {
      message: v.familiesMustDiffer,
      path: ['toFamilyId'],
    });
}

export const settlementSchema = createSettlementSchema(TRANSLATIONS.pt.validation);
export type SettlementFormValues = z.infer<typeof settlementSchema>;
