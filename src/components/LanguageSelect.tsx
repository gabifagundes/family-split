import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { LANGUAGE_OPTIONS, type LanguageCode } from '../types';
import { useI18n } from '../lib/i18n';

interface LanguageSelectProps {
  value: LanguageCode;
  onChange: (language: LanguageCode) => void;
  compact?: boolean;
}

export function LanguageSelect({ value, onChange, compact = true }: LanguageSelectProps) {
  const { t } = useI18n();
  const current = LANGUAGE_OPTIONS.find((opt) => opt.value === value) ?? LANGUAGE_OPTIONS[0];

  return (
    <Select.Root value={value} onValueChange={(v) => onChange(v as LanguageCode)}>
      <Select.Trigger
        aria-label={t.common.language}
        title={t.common.language}
        className={`flex shrink-0 items-center justify-between gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 ${
          compact ? 'h-10 px-2.5' : 'h-11 w-full px-3 text-sm'
        }`}
      >
        <span className="flex items-center gap-1.5 truncate">
          <Globe className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          <span>{compact ? current.shortLabel : current.label}</span>
        </span>
        <Select.Icon className="shrink-0 text-slate-400">
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={4}
          align="end"
          className="z-50 min-w-[140px] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <Select.Viewport className="p-1">
            {LANGUAGE_OPTIONS.map((opt) => (
              <Select.Item
                key={opt.value}
                value={opt.value}
                className="relative flex cursor-pointer select-none items-center justify-between rounded-md py-2 pl-3 pr-8 text-sm text-slate-800 outline-none data-[highlighted]:bg-teal-50 data-[highlighted]:text-teal-900 dark:text-slate-100 dark:data-[highlighted]:bg-teal-950/60 dark:data-[highlighted]:text-teal-200"
              >
                <Select.ItemText>{opt.label}</Select.ItemText>
                <Select.ItemIndicator className="absolute right-2.5 flex items-center text-teal-700 dark:text-teal-400">
                  <Check className="h-4 w-4" aria-hidden="true" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
