import type { SVGProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * 볼펜으로 그은 선. 누르는 요소에는 쓰지 않고 사용자가 남긴 결과와 로고에만 쓴다.
 * 글자 모양은 에이투지체 Bold 윤곽에서 i, j의 점을 뺀 것이다.
 */
const WORDMARK =
  'M25 395Q25 289 76.5 201Q128 113 217.5 61.5Q307 10 415 10Q508 10 582.5 43Q657 76 710 140L615 240Q581 194 529.5 169.5Q478 145 415 145Q346 145 290 177.5Q234 210 202 267Q170 324 170 395Q170 469 200.5 525.5Q231 582 284.5 613.5Q338 645 405 645Q494 645 549.5 602Q605 559 620 480L395 480L395 355L775 355L775 375Q775 504 728 595.5Q681 687 597.5 733.5Q514 780 405 780Q302 780 214.5 728.5Q127 677 76 589Q25 501 25 395ZM980 255L980 770L840 770L840 255ZM875 925L965 840Q976 854 990.5 859.5Q1005 865 1025 865Q1053 865 1071.5 849.5Q1090 834 1090 805L1090 255L1225 255L1225 805Q1225 863 1200 906Q1175 949 1131.5 972Q1088 995 1035 995Q981 995 944 978Q907 961 875 925ZM1285 510Q1285 436 1320 375.5Q1355 315 1417 280Q1479 245 1555 245Q1631 245 1694 280Q1757 315 1793.5 375.5Q1830 436 1830 510Q1830 584 1793.5 646Q1757 708 1694 744Q1631 780 1555 780Q1479 780 1417 744Q1355 708 1320 646Q1285 584 1285 510ZM1690 510Q1690 451 1651 413Q1612 375 1555 375Q1498 375 1461.5 412.5Q1425 450 1425 510Q1425 570 1462 610Q1499 650 1555 650Q1615 650 1652.5 610.5Q1690 571 1690 510ZM2030 0L2030 770L1890 770L1890 0Z';
const CIRCLES = [
  'M41.0 8.9Q76.2 2.1 96.0 1.7Q115.8 1.4 133.4 4.7Q151.0 8.0 164.4 13.1Q177.8 18.3 184.2 24.9Q190.6 31.6 192.5 38.7Q194.5 45.7 188.6 52.6Q182.7 59.4 171.6 65.7Q160.5 71.9 142.4 75.3Q124.3 78.7 104.0 79.1Q83.8 79.5 66.0 76.0Q48.3 72.5 35.0 67.2Q21.8 61.8 14.2 55.2Q6.6 48.6 5.6 41.4Q4.6 34.2 8.4 26.8Q12.1 19.4 25.7 13.7Q39.3 8.0 57.2 4.1',
  'M42.4 9.6Q76.2 2.1 95.9 1.9Q115.7 1.8 133.3 4.9Q151.0 8.0 164.2 13.2Q177.4 18.4 184.1 25.0Q190.7 31.6 192.5 38.6Q194.2 45.7 189.0 52.7Q183.8 59.7 171.8 65.6Q159.7 71.5 142.0 75.1Q124.3 78.8 104.2 78.8Q84.1 78.8 66.4 75.5Q48.7 72.2 35.6 66.9Q22.4 61.7 14.5 55.2Q6.6 48.6 5.2 41.4Q3.7 34.2 8.8 27.0Q13.9 19.8 25.7 13.4Q37.5 7.1 56.3 3.6',
];

const PEN = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export function Logo({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      role="img"
      aria-label="Gijol"
      viewBox="0 -140 2060 1160"
      className={cn('h-9 w-auto shrink-0 overflow-visible text-slate-900', className)}
      {...props}
    >
      <path d={WORDMARK} fill="currentColor" />
      <g {...PEN} strokeWidth={62} className="text-primary">
        <path d="M735 60C850 5 945 -45 1040 -85C1140 -45 1240 0 1335 55C1240 105 1140 150 1042 190C940 150 840 110 735 60Z" />
        <path d="M1335 55C1342 120 1340 170 1332 235" />
      </g>
    </svg>
  );
}

export function GradCap({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 88"
      className={cn('text-primary w-24 shrink-0', className)}
      {...props}
      {...PEN}
      strokeWidth={2.4}
    >
      <path d="M28 37C28 46 28 54 29 61C44 71 76 71 91 61C92 54 92 46 92 37" />
      <path
        strokeWidth={1.4}
        d="M34 42L31 58M42 45L38 64M51 48L46 66M60 51L54 68M69 48L63 68M78 45L72 66M86 41L81 64"
      />
      <path fill="#fff" d="M4 27C22 19 40 11 59 4C78 11 97 18 116 27C98 36 79 43 60 50C41 43 22 36 4 27" />
      <path d="M60 26C76 28 92 31 104 35C105 46 105 55 104 64M104 64C100 70 99 76 98 83M104 64C105 71 105 77 105 84M104 64C108 70 110 75 111 81" />
    </svg>
  );
}

/** 끝낸 것에 긋는 체크. 옆에 뜻이 글자로 없으면 label을 준다. */
export function PenCheck({ className, label, ...props }: SVGProps<SVGSVGElement> & { label?: string }) {
  return (
    <svg
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      viewBox="0 0 36 30"
      className={cn('text-primary h-5 w-6 shrink-0', className)}
      {...props}
      {...PEN}
      strokeWidth={3}
    >
      <path d="M4 15C8 18 11 22 13 26C17 15 24 7 32 3" />
    </svg>
  );
}

/** 숫자를 볼펜으로 두른다. drawKey가 바뀔 때만 다시 긋는다. */
export function PenCircle({ children, drawKey = 0 }: { children: React.ReactNode; drawKey?: number }) {
  return (
    <span className="relative mr-4 ml-3 inline-block whitespace-nowrap sm:mr-6 sm:ml-4">
      <svg
        key={drawKey}
        aria-hidden="true"
        viewBox="0 0 200 80"
        preserveAspectRatio="none"
        className={cn(
          'text-primary pointer-events-none absolute -inset-x-3.5 -inset-y-0.5 h-[calc(100%+4px)] w-[calc(100%+28px)] overflow-visible sm:-inset-x-5 sm:w-[calc(100%+40px)]',
          drawKey > 0 && 'pen-draw',
        )}
        {...PEN}
        strokeWidth={3}
      >
        <path d={CIRCLES[drawKey % 2]} vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="pen-mark relative px-0">{children}</span>
    </span>
  );
}
