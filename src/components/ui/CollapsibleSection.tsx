import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';

interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  id?: string;
}

export function CollapsibleSection({
  title,
  subtitle,
  defaultOpen = false,
  icon,
  children,
  id,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Collapsible.Root
      id={id}
      open={open}
      onOpenChange={setOpen}
      className="scroll-mt-20 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <Collapsible.Trigger className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 rounded-xl dark:hover:bg-slate-800/50">
        <div className="flex min-w-0 items-center gap-3">
          {icon && (
            <span className="shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true">
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 dark:text-slate-400 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </Collapsible.Trigger>

      <Collapsible.Content className="collapsible-content border-t border-slate-200 px-5 py-5 dark:border-slate-800">
        {children}
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
