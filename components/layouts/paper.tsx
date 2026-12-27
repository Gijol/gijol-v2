import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const dots = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const RING = dots(
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="26"><rect x="27.5" width="9" height="26" rx="4.5" fill="#8a909c"/></svg>',
);
const HOLE = dots(
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="16"><circle cx="32" cy="8" r="7.5" fill="#dfe2e7"/></svg>',
);

/** 책상 위에 놓인 스프링 노트 한 장. 모든 화면의 바탕이다. */
export function Paper({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="bg-desk min-h-dvh pt-6 md:px-6 md:pt-8 md:pb-10">
      <div className="relative mx-auto max-w-[76rem]">
        <div
          aria-hidden="true"
          className="absolute inset-x-3 -top-3.5 h-[26px] md:inset-x-5"
          style={{ backgroundImage: RING, backgroundRepeat: 'round no-repeat' }}
        />
        <div
          className={cn(
            'bg-background min-h-[calc(100dvh-1.5rem)] px-5 md:min-h-[calc(100dvh-4.5rem)] md:rounded-md md:px-10',
            className,
          )}
        >
          <div
            aria-hidden="true"
            className="-mx-2 h-[30px] pt-3.5 md:-mx-5"
            style={{ backgroundImage: HOLE, backgroundRepeat: 'round no-repeat', backgroundPosition: '0 14px' }}
          />
          {children}
        </div>
      </div>
    </div>
  );
}
