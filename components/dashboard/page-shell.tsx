import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function DashboardPageShell({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('w-full', className)} {...props} />;
}

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4', className)}>
      <div className="min-w-0">
        <h1 className="text-3xl leading-snug font-bold text-balance">{title}</h1>
        {description && <p className="text-muted-foreground mt-1 text-pretty">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function SectionHeader({
  title,
  actions,
  className,
}: {
  title: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-3 flex flex-wrap items-center justify-between gap-3', className)}>
      <h2 className="text-lg font-bold">{title}</h2>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** 화면 아래에 붙는 마지막 단계. 휴대폰에서는 아래 메뉴 위에 놓인다. */
export function StickyActions({ children }: { children: ReactNode }) {
  return (
    <div className="border-border bg-background sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-5 mt-8 border-t px-5 py-3 md:bottom-0 md:mx-0 md:px-0 md:py-4">
      {children}
    </div>
  );
}
