'use client';

import * as React from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@components/ui/popover';
import { cn } from '@/lib/utils';

export type Option = {
  label: string;
  value: string;
  group?: string;
  description?: string;
};

interface MultiSelectProps {
  id?: string;
  options: Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  optionName?: string;
  ariaLabel?: string;
  portalled?: boolean;
  className?: string;
}

export function MultiSelect({
  id,
  options,
  selected,
  onChange,
  placeholder = '선택…',
  searchPlaceholder,
  optionName = '선택지',
  ariaLabel,
  portalled = true,
  className,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');
  const selectedLabels = selected.map((value) => options.find((option) => option.value === value)?.label || value);

  const filteredOptions = options.filter(
    (option) =>
      option.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      option.value.toLowerCase().includes(searchTerm.toLowerCase()) ||
      option.group?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleSelect = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter((item) => item !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) setSearchTerm('');
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-label={ariaLabel || placeholder}
          aria-expanded={open}
          className={cn(
            'border-input hover:border-primary focus-visible:border-primary aria-expanded:border-primary bg-background flex min-h-11 w-full touch-manipulation items-center gap-2 rounded-lg border px-3 py-2 text-left text-base transition-colors',
            className,
          )}
        >
          <span className={cn('min-w-0 flex-1 truncate', selected.length === 0 && 'text-muted-foreground')}>
            {selectedLabels.length > 0 ? selectedLabels.join(', ') : placeholder}
          </span>
          <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        portalled={portalled}
        className="z-[100] w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-2rem)] min-w-[18rem] overflow-hidden p-0"
        align="start"
      >
        <div className="flex items-center gap-2 border-b border-slate-200 px-3">
          <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            name="multi-select-search"
            autoComplete="off"
            className="placeholder:text-muted-foreground flex h-11 w-full min-w-0 bg-transparent py-3 text-sm focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={`${optionName} 검색`}
            placeholder={searchPlaceholder || `${optionName} 검색…`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div
          className="max-h-80 overflow-y-auto overscroll-contain p-1.5"
          role="listbox"
          aria-label={optionName}
          aria-multiselectable="true"
        >
          {filteredOptions.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center text-sm">찾는 이름이 없어요.</p>
          ) : (
            filteredOptions.map((option, index) => (
              <React.Fragment key={option.value}>
                {option.group && option.group !== filteredOptions[index - 1]?.group && (
                  <p
                    role="presentation"
                    className="flex items-baseline justify-between gap-2 px-2.5 pt-3 pb-1 text-xs font-bold text-slate-700 first:pt-1.5"
                  >
                    {option.group}
                    {option.description && <span className="font-normal text-slate-500">{option.description}</span>}
                  </p>
                )}
                <button
                  type="button"
                  role="option"
                  aria-selected={selected.includes(option.value)}
                  className="hover:bg-accent relative flex min-h-11 w-full touch-manipulation items-center rounded-md px-2.5 py-2 text-left text-base"
                  onClick={() => handleSelect(option.value)}
                >
                  <div
                    className={cn(
                      'border-input mr-2.5 flex size-5 items-center justify-center rounded-sm border',
                      selected.includes(option.value)
                        ? 'border-primary bg-primary text-primary-foreground'
                        : '[&_svg]:invisible',
                    )}
                  >
                    <Check aria-hidden="true" className="h-4 w-4" />
                  </div>
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                </button>
              </React.Fragment>
            ))
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {searchTerm && `검색 결과 ${filteredOptions.length}개`}
        </p>
      </PopoverContent>
    </Popover>
  );
}
