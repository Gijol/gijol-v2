import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/** 고를 것이 짧고 익숙한 목록이면 휴대폰의 기본 선택 화면을 쓴다. */
export const NativeSelect = React.forwardRef<HTMLSelectElement, React.ComponentPropsWithoutRef<'select'>>(
  ({ className, ...props }, ref) => (
    <span className={cn('relative inline-block w-full', className)}>
      <select
        ref={ref}
        className="border-input bg-background hover:border-primary focus-visible:border-primary disabled:border-border disabled:bg-muted disabled:text-muted-foreground h-11 w-full appearance-none truncate rounded-lg border pr-9 pl-3 text-base transition-colors disabled:cursor-not-allowed"
        {...props}
      />
      <ChevronDown
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
      />
    </span>
  ),
);
NativeSelect.displayName = 'NativeSelect';
