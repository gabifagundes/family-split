import { z } from 'zod';
import { FIELD_LIMITS } from '../types';
import { parseBRLToCents } from './splitMath';

const ID_PATTERN = /^[a-zA-Z0-9_-]*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu e-mail.')
    .email('Informe um e-mail válido.')
    .max(160, 'E-mail muito longo.'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.').max(128),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(6, 'Informe sua senha atual.').max(128),
    newPassword: z
      .string()
      .min(6, 'A nova senha deve ter pelo menos 6 caracteres.')
      .max(128, 'Senha muito longa.'),
    confirmPassword: z.string().min(1, 'Confirme a nova senha.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'As senhas não coincidem.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'A nova senha deve ser diferente da senha atual.',
    path: ['newPassword'],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const familySchema = z.object({
  name: z
    .string()
    .trim()
    .min(FIELD_LIMITS.familyNameMin, `Mínimo de ${FIELD_LIMITS.familyNameMin} caracteres.`)
    .max(FIELD_LIMITS.familyNameMax, `Máximo de ${FIELD_LIMITS.familyNameMax} caracteres.`),
  adultName: z
    .string()
    .trim()
    .min(FIELD_LIMITS.adultNameMin, `Mínimo de ${FIELD_LIMITS.adultNameMin} caracteres.`)
    .max(FIELD_LIMITS.adultNameMax, `Máximo de ${FIELD_LIMITS.adultNameMax} caracteres.`),
  kidsCount: z
    .number({ message: 'Informe um número válido.' })
    .int('Use um número inteiro.')
    .min(FIELD_LIMITS.kidsMin, 'Não pode ser negativo.')
    .max(FIELD_LIMITS.kidsMax, `Máximo de ${FIELD_LIMITS.kidsMax} crianças.`),
  ownerUid: z
    .string()
    .trim()
    .max(FIELD_LIMITS.idMax, 'UID muito longo.')
    .regex(ID_PATTERN, 'UID deve conter apenas letras, números, _ ou -.'),
  role: z.enum(['admin', 'member']),
  active: z.boolean(),
});

export type FamilyFormValues = z.infer<typeof familySchema>;

export const billSchema = z.object({
  title: z
    .string()
    .trim()
    .min(FIELD_LIMITS.billTitleMin, 'Descreva a despesa (mínimo 2 caracteres).')
    .max(FIELD_LIMITS.billTitleMax, `Máximo de ${FIELD_LIMITS.billTitleMax} caracteres.`),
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
    .min(1, 'Informe o valor em reais.')
    .refine((val) => {
      const cents = parseBRLToCents(val);
      return cents !== null && cents >= FIELD_LIMITS.amountMinCents && cents <= FIELD_LIMITS.amountMaxCents;
    }, 'Informe um valor válido entre R$ 0,01 e R$ 1.000.000,00.'),
  paidByFamilyId: z.string().min(1, 'Selecione qual família pagou.'),
  date: z.string().regex(DATE_PATTERN, 'Escolha uma data válida.'),
  notes: z
    .string()
    .trim()
    .max(FIELD_LIMITS.notesMax, `Máximo de ${FIELD_LIMITS.notesMax} caracteres.`),
});

export type BillFormValues = z.infer<typeof billSchema>;

export const settlementSchema = z
  .object({
    fromFamilyId: z.string().min(1, 'Selecione quem pagou.'),
    toFamilyId: z.string().min(1, 'Selecione quem recebeu.'),
    amountText: z
      .string()
      .trim()
      .min(1, 'Informe o valor pago.')
      .refine((val) => {
        const cents = parseBRLToCents(val);
        return cents !== null && cents >= FIELD_LIMITS.amountMinCents && cents <= FIELD_LIMITS.amountMaxCents;
      }, 'Informe um valor válido entre R$ 0,01 e R$ 1.000.000,00.'),
    date: z.string().regex(DATE_PATTERN, 'Escolha uma data válida.'),
    notes: z.string().trim().max(FIELD_LIMITS.notesMax, `Máximo de ${FIELD_LIMITS.notesMax} caracteres.`),
  })
  .refine((data) => data.fromFamilyId !== data.toFamilyId, {
    message: 'As famílias devem ser diferentes.',
    path: ['toFamilyId'],
  });

export type SettlementFormValues = z.infer<typeof settlementSchema>;
