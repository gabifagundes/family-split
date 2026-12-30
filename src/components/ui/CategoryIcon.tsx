import {
  ArrowLeftRight,
  Car,
  HeartPulse,
  Home,
  MoreHorizontal,
  PartyPopper,
  Receipt,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import type { BillCategory } from '../../types';

const CATEGORY_CONFIG: Record<BillCategory, { icon: LucideIcon; className: string }> = {
  alimentacao: {
    icon: Utensils,
    className:
      'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
  hospedagem: {
    icon: Home,
    className:
      'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
  },
  transporte: {
    icon: Car,
    className:
      'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  },
  lazer: {
    icon: PartyPopper,
    className:
      'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  },
  saude: {
    icon: HeartPulse,
    className:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  },
  casa: {
    icon: Receipt,
    className:
      'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
  },
  outros: {
    icon: MoreHorizontal,
    className:
      'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
  acerto: {
    icon: ArrowLeftRight,
    className:
      'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
  },
};

export function CategoryIcon({
  category,
  size = 'md',
}: {
  category: BillCategory;
  size?: 'sm' | 'md';
}) {
  const config = CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG.outros;
  const Icon = config.icon;
  const boxClass = size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-10 w-10 rounded-xl';
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${boxClass} ${config.className}`}
      aria-hidden="true"
    >
      <Icon className={iconClass} />
    </span>
  );
}

const AVATAR_PALETTES = [
  'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-200',
  'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-200',
  'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200',
  'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200',
  'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-200',
  'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200',
  'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-200',
];

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'F';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0][0] ?? ''}${words[words.length - 1][0] ?? ''}`.toUpperCase();
}

export function FamilyAvatar({
  name,
  seed,
  size = 'md',
  highlight = false,
}: {
  name: string;
  seed?: string;
  size?: 'sm' | 'md' | 'lg';
  highlight?: boolean;
}) {
  const palette = highlight
    ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
    : AVATAR_PALETTES[hashSeed(seed ?? name) % AVATAR_PALETTES.length];
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
        ? 'h-12 w-12 text-base'
        : 'h-10 w-10 text-sm';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold tracking-tight ${sizeClass} ${palette}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}
