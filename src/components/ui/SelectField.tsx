import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SelectFieldProps {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

export function SelectField({
  id,
  value,
  onValueChange,
  options,
  placeholder = 'Selecione...',
  disabled = false,
  ariaLabel,
}: SelectFieldProps) {
  return (
    <Select.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <Select.Trigger
        id={id}
        aria-label={ariaLabel}
        className="flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-colors hover:border-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-slate-600 dark:focus-visible:ring-teal-400 dark:focus-visible:ring-offset-slate-950"
      >
        <span className="truncate text-left">
          <Select.Value placeholder={placeholder} />
        </span>
        <Select.Icon className="shrink-0 text-slate-500 dark:text-slate-400">
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={4}
          className="z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <Select.Viewport className="p-1">
            {options.map((opt) => (
              <Select.Item
                key={opt.value}
                value={opt.value}
                className="relative flex min-h-[40px] cursor-pointer select-none items-center rounded-md py-2 pl-8 pr-3 text-sm text-slate-900 outline-none transition-colors data-[highlighted]:bg-teal-50 data-[highlighted]:text-teal-900 dark:text-slate-100 dark:data-[highlighted]:bg-teal-950/60 dark:data-[highlighted]:text-teal-100"
              >
                <Select.ItemIndicator className="absolute left-2.5 flex items-center justify-center text-teal-700 dark:text-teal-400">
                  <Check className="h-4 w-4" aria-hidden="true" />
                </Select.ItemIndicator>
                <div className="min-w-0">
                  <Select.ItemText>{opt.label}</Select.ItemText>
                  {opt.sublabel && (
                    <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">
                      {opt.sublabel}
                    </span>
                  )}
                </div>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
