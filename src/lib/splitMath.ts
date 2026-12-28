import type {
  Bill,
  Family,
  FamilyBalance,
  MonthlySpending,
  ParticipationMode,
  SuggestedTransfer,
} from '../types';

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export function formatBRL(cents: number): string {
  return brlFormatter.format(cents / 100);
}

export function centsToInputBRL(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}

export function parseBRLToCents(raw: string): number | null {
  const cleaned = raw.replace(/R\$/gi, '').replace(/\s+/g, '').trim();
  if (!cleaned) return null;

  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    // Formato pt-BR: 1.234,56
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    // Ex.: 1.200
    normalized = cleaned.replace(/\./g, '');
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed * 100);
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateBR(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatMonthBR(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const idx = Number.parseInt(month, 10) - 1;
  if (!year || idx < 0 || idx > 11) return monthKey;
  return `${MONTH_NAMES[idx]}/${year.slice(-2)}`;
}

export function getFamilySharesForMode(family: Family, mode: ParticipationMode): number {
  if (mode === 'out') return 0;
  if (mode === 'adult_only') return 1;
  return 1 + Math.max(0, family.kidsCount);
}

export function computeSharesByFamily(
  families: Family[],
  participants: Record<string, ParticipationMode>,
): Record<string, number> {
  const shares: Record<string, number> = {};
  for (const family of families) {
    const mode = participants[family.id] ?? 'out';
    const s = getFamilySharesForMode(family, mode);
    if (s > 0) {
      shares[family.id] = s;
    }
  }
  return shares;
}

/**
 * Divide `amountCents` exatamente pelas cotas, distribuindo centavos restantes
 * de forma determinística para que a soma bata exatamente com o total.
 */
export function splitAmountByShares(
  amountCents: number,
  sharesByFamily: Record<string, number>,
): Record<string, number> {
  const entries = Object.entries(sharesByFamily)
    .filter(([, shares]) => shares > 0)
    .sort(([a], [b]) => a.localeCompare(b));

  const totalShares = entries.reduce((sum, [, shares]) => sum + shares, 0);
  const result: Record<string, number> = {};
  if (totalShares <= 0 || amountCents <= 0) return result;

  const basePerShare = Math.floor(amountCents / totalShares);
  let remainder = amountCents - basePerShare * totalShares;

  for (const [familyId, shares] of entries) {
    const extra = Math.min(remainder, shares);
    result[familyId] = basePerShare * shares + extra;
    remainder -= extra;
  }

  return result;
}

export function getTotalShares(sharesByFamily: Record<string, number>): number {
  return Object.values(sharesByFamily).reduce((acc, n) => acc + (n > 0 ? n : 0), 0);
}

export function computeBalances(families: Family[], bills: Bill[]): FamilyBalance[] {
  const map = new Map<string, FamilyBalance>();

  for (const family of families) {
    map.set(family.id, {
      family,
      paidCents: 0,
      owedCents: 0,
      settlementsSentCents: 0,
      settlementsReceivedCents: 0,
      netCents: 0,
      peopleCount: 1 + Math.max(0, family.kidsCount),
    });
  }

  for (const bill of bills) {
    if (bill.type === 'settlement') {
      const from = map.get(bill.paidByFamilyId);
      const to = map.get(bill.toFamilyId);
      if (from) {
        from.settlementsSentCents += bill.amountCents;
        from.netCents += bill.amountCents;
      }
      if (to) {
        to.settlementsReceivedCents += bill.amountCents;
        to.netCents -= bill.amountCents;
      }
      continue;
    }

    const payer = map.get(bill.paidByFamilyId);
    if (payer) {
      payer.paidCents += bill.amountCents;
      payer.netCents += bill.amountCents;
    }

    const owedMap = splitAmountByShares(bill.amountCents, bill.sharesByFamily);
    for (const [familyId, shareCents] of Object.entries(owedMap)) {
      const entry = map.get(familyId);
      if (entry) {
        entry.owedCents += shareCents;
        entry.netCents -= shareCents;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.netCents - a.netCents);
}

/**
 * Sugere o menor conjunto prático de transferências para zerar os saldos.
 */
export function computeSuggestedTransfers(balances: FamilyBalance[]): SuggestedTransfer[] {
  const debtors = balances
    .filter((b) => b.netCents < 0)
    .map((b) => ({ id: b.family.id, name: b.family.name, amount: -b.netCents }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = balances
    .filter((b) => b.netCents > 0)
    .map((b) => ({ id: b.family.id, name: b.family.name, amount: b.netCents }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: SuggestedTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const transferAmount = Math.min(d.amount, c.amount);

    if (transferAmount > 0) {
      transfers.push({
        fromFamilyId: d.id,
        fromFamilyName: d.name,
        toFamilyId: c.id,
        toFamilyName: c.name,
        amountCents: transferAmount,
      });
    }

    d.amount -= transferAmount;
    c.amount -= transferAmount;

    if (d.amount === 0) i++;
    if (c.amount === 0) j++;
  }

  return transfers;
}

export function computeMonthlySpending(bills: Bill[], familyId?: string | null): MonthlySpending[] {
  const byMonth = new Map<string, { totalCents: number; familyShareCents: number; count: number }>();

  for (const bill of bills) {
    if (bill.type !== 'expense') continue;
    const current = byMonth.get(bill.monthKey) ?? { totalCents: 0, familyShareCents: 0, count: 0 };
    current.totalCents += bill.amountCents;
    current.count += 1;

    if (familyId) {
      const split = splitAmountByShares(bill.amountCents, bill.sharesByFamily);
      current.familyShareCents += split[familyId] ?? 0;
    }

    byMonth.set(bill.monthKey, current);
  }

  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([monthKey, stats]) => ({
      monthKey,
      label: formatMonthBR(monthKey),
      totalCents: stats.totalCents,
      totalBRL: Number((stats.totalCents / 100).toFixed(2)),
      familyShareCents: stats.familyShareCents,
      familyShareBRL: Number((stats.familyShareCents / 100).toFixed(2)),
      count: stats.count,
    }));
}
