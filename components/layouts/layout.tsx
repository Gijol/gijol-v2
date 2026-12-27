import type { ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Logo } from '@components/brand/pen';
import { isActiveNavLink, navLinks } from '@const/nav-links';
import { cn } from '@/lib/utils';
import { Paper } from './paper';

function TopNav({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="주요 메뉴" className="flex gap-7">
      {navLinks.map((link) => {
        const active = isActiveNavLink(link, pathname);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-11 items-center gap-1.5 border-b-2 text-[1.0625rem] transition-colors duration-150',
              active
                ? 'border-primary text-primary font-bold'
                : 'text-foreground hover:text-primary border-transparent',
            )}
          >
            <link.icon aria-hidden="true" className="hidden size-[1.125rem] lg:block" strokeWidth={1.8} />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

function BottomNav({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="주요 메뉴"
      className="border-border bg-background fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t px-1 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {navLinks.map((link) => {
        const active = isActiveNavLink(link, pathname);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-16 touch-manipulation flex-col items-center justify-center gap-1 rounded-lg text-xs',
              active ? 'text-primary font-bold' : 'text-muted-foreground',
            )}
          >
            <link.icon aria-hidden="true" className="size-6" strokeWidth={1.8} />
            {link.shortLabel ?? link.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useRouter();
  // 로드맵 그림판과 시간표 편집은 화면 전체를 쓴다.
  const isWorkspace = [
    '/dashboard/roadmap/create',
    '/dashboard/roadmap/[slug]',
    '/dashboard/timetable/[planId]',
  ].includes(pathname);

  const header = (
    <header
      className={cn(
        'hidden items-center justify-between gap-10 md:flex',
        isWorkspace ? 'border-border h-16 shrink-0 border-b px-6' : 'pt-3 pb-8',
      )}
    >
      <Link href="/dashboard" aria-label="Gijol, 내 졸업으로 이동" className="rounded-sm">
        <Logo />
      </Link>
      <TopNav pathname={pathname} />
    </header>
  );

  return (
    <>
      <a
        href="#dashboard-content"
        className="bg-primary fixed top-3 left-3 z-[100] -translate-y-20 rounded-lg px-4 py-2 font-bold text-white focus:translate-y-0"
      >
        본문으로 건너뛰기
      </a>
      {isWorkspace ? (
        <div className="bg-background flex h-dvh flex-col overflow-hidden pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
          {header}
          <main id="dashboard-content" tabIndex={-1} className="min-h-0 flex-1 outline-none">
            {children}
          </main>
        </div>
      ) : (
        <Paper className="pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-12">
          {header}
          <main id="dashboard-content" tabIndex={-1} className="pt-3 outline-none md:pt-0">
            {children}
          </main>
        </Paper>
      )}
      <BottomNav pathname={pathname} />
    </>
  );
}
