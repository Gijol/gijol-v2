import * as React from 'react';

import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'file:text-foreground border-input bg-background placeholder:text-muted-foreground focus-visible:border-primary disabled:border-border disabled:bg-muted disabled:text-muted-foreground aria-[invalid=true]:border-destructive flex h-11 w-full rounded-lg border px-3 text-base transition-colors file:border-0 file:bg-transparent file:text-sm disabled:cursor-not-allowed',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export { Input };
