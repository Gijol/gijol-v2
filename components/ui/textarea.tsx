import * as React from 'react';

import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        'border-input bg-background placeholder:text-muted-foreground focus-visible:border-primary disabled:border-border disabled:bg-muted disabled:text-muted-foreground aria-[invalid=true]:border-destructive flex min-h-24 w-full rounded-lg border px-3 py-2.5 text-base transition-colors disabled:cursor-not-allowed',
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = 'Textarea';

export { Textarea };
