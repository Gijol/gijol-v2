import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const HOSTED_YEAR = 2026;

/** 학사편람 근거. 2026년 편람은 해당 쪽을 새 탭으로 열고, 사이트에 없는 연도는 쪽수만 알려준다. */
export function HandbookLink({
  year = HOSTED_YEAR,
  page,
  className,
}: {
  year?: number;
  page: number;
  className?: string;
}) {
  // 지난 편람은 인쇄 쪽수와 PDF 쪽수가 달라 PDF 기준임을 밝힌다.
  const label = year === HOSTED_YEAR ? `${year} 편람 ${page}쪽` : `${year} 편람 PDF ${page}쪽`;
  if (year !== HOSTED_YEAR)
    return <span className={cn('text-sm text-slate-600 tabular-nums', className)}>{label}</span>;
  return (
    <a
      href={`/academic-manual/${year}.pdf#page=${page}`}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex items-center gap-0.5 rounded-sm text-sm whitespace-nowrap text-blue-700 tabular-nums underline-offset-4 hover:underline',
        className,
      )}
    >
      {label}
      <ArrowUpRight aria-hidden="true" className="size-3" />
    </a>
  );
}
