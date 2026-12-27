import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { HandbookLink } from '@components/dashboard/handbook-link';
import { NativeSelect } from '@components/ui/native-select';
import { cn } from '@/lib/utils';
import {
  GROUP_TITLES,
  isCreditRow,
  rowUnit,
  sumCredits,
  type CertificateAllocation,
  type CertificateIssue,
  type CertificateRow,
  type CertificateRowKey,
  type CreditSplit,
} from '../rows';

const COLUMNS =
  'grid grid-cols-[minmax(0,1fr)_3rem_3rem_2.5rem] items-center gap-x-2 sm:grid-cols-[minmax(0,1fr)_10rem_4.5rem_4.5rem_4rem] sm:gap-x-4';

export function CreditTable({
  rows,
  allocations,
  sums,
  issues,
  overrides,
  programNames,
  entryYear,
  onMove,
}: {
  rows: CertificateRow[];
  allocations: CertificateAllocation[];
  sums: Record<CertificateRowKey, CreditSplit>;
  issues: CertificateIssue[];
  overrides: Record<string, CertificateRowKey>;
  programNames: Partial<Record<string, string>>;
  entryYear: number;
  onMove: (id: string, row: CertificateRowKey | null) => void;
}) {
  const [open, setOpen] = useState<CertificateRowKey | null>(null);
  const total = sumCredits(sums);
  const nameOf = (row: CertificateRow) => {
    const program = /^(minor|double)\d/.exec(row.key)?.[0];
    const name = program && programNames[program];
    return name ? `${name} ${row.key.endsWith('Required') ? '전공필수' : '전공선택'}` : row.label;
  };
  const groups = Array.from(new Set(rows.map((row) => row.group))).filter(
    (group) => group !== 'excluded' || sums.excluded.total > 0,
  );

  return (
    <div className="rounded-xl border border-slate-300 bg-white">
      <div
        className={cn(COLUMNS, 'rounded-t-xl border-b border-slate-300 bg-slate-50 px-4 py-2.5 text-xs text-slate-700')}
      >
        <span>이수학점 구분</span>
        <span className="hidden sm:block">기준</span>
        <span className="text-right">이수완료</span>
        <span className="text-right">수강 중</span>
        <span className="pr-1 text-right">계</span>
      </div>

      {groups.map((group) => (
        <section key={group} aria-label={GROUP_TITLES[group]}>
          <h3 className="border-b border-slate-200 px-4 pt-5 pb-2 text-sm font-bold text-slate-950">
            {GROUP_TITLES[group]}
          </h3>
          <ul className="divide-y divide-slate-100 border-b border-slate-200">
            {rows
              .filter((row) => row.group === group)
              .map((row) => {
                const courses = allocations.filter((item) => item.row === row.key);
                const issue = issues.find((item) => item.row === row.key);
                const review = courses.some((item) => item.review && !overrides[item.id] && row.key !== 'excluded');
                const expanded = open === row.key;
                const sum = sums[row.key];
                return (
                  <li key={row.key}>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setOpen(expanded ? null : row.key)}
                      className={cn(
                        COLUMNS,
                        'min-h-11 w-full cursor-pointer px-4 py-2 text-left text-sm transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-700',
                        expanded && 'bg-blue-50/60 hover:bg-blue-50/60',
                      )}
                    >
                      <span className="flex min-w-0 items-start gap-2">
                        <ChevronDown
                          aria-hidden="true"
                          className={cn(
                            'mt-0.5 size-4 shrink-0 text-slate-500 transition-transform motion-reduce:transition-none',
                            expanded && 'rotate-180',
                          )}
                        />
                        <span className="min-w-0">
                          <span className="block text-slate-950">{nameOf(row)}</span>
                          <span className="block text-xs text-slate-600 sm:hidden">{row.standard}</span>
                          {(issue || review) && (
                            <span className="block text-xs">
                              <span className="pen-mark">{issue ? issue.message : '확인할 과목이 있어요.'}</span>
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="hidden text-slate-600 sm:block">{row.standard}</span>
                      <Amount value={sum.completed} />
                      <Amount value={sum.inProgress} />
                      <Amount value={sum.total} strong />
                    </button>
                    {expanded && (
                      <div className="bg-blue-50/60 px-4 pt-1 pb-4 sm:pl-10">
                        <p className="flex flex-wrap items-baseline gap-x-3 text-xs leading-5 text-slate-700">
                          {row.help}
                          <HandbookLink page={row.page === 33 && entryYear <= 2020 ? 34 : row.page} />
                        </p>
                        {courses.length === 0 ? (
                          <p className="mt-3 text-sm text-slate-600">이 칸에 적은 과목이 없어요.</p>
                        ) : (
                          <ul className="mt-2 divide-y divide-blue-100">
                            {courses.map((course) => (
                              <CourseRow
                                key={course.id}
                                course={course}
                                rows={rows}
                                nameOf={nameOf}
                                moved={Boolean(overrides[course.id])}
                                onMove={onMove}
                              />
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
          </ul>
          {group === 'free' && (
            <div
              className={cn(
                COLUMNS,
                'border-b border-slate-300 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-950',
              )}
            >
              <span>계</span>
              <span className="hidden font-normal text-slate-600 sm:block">130학점 이상</span>
              <Amount value={total.completed} strong />
              <Amount value={total.inProgress} strong />
              <Amount value={total.total} strong />
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

function Amount({ value, strong = false }: { value: number; strong?: boolean }) {
  return (
    <span
      className={cn(
        'pr-1 text-right tabular-nums',
        value === 0 ? 'text-slate-500' : 'text-slate-950',
        strong && value > 0 && 'font-bold',
      )}
    >
      {value}
    </span>
  );
}

function CourseRow({
  course,
  rows,
  nameOf,
  moved,
  onMove,
}: {
  course: CertificateAllocation;
  rows: CertificateRow[];
  nameOf: (row: CertificateRow) => string;
  moved: boolean;
  onMove: (id: string, row: CertificateRowKey | null) => void;
}) {
  // 학점 과목과 무학점 필수는 단위가 달라 서로 옮길 수 없다.
  const noCredit = !isCreditRow(course.row) && course.row !== 'excluded';
  const targets = rows.filter((row) => (!isCreditRow(row.key) && row.key !== 'excluded') === noCredit);
  return (
    <li className="flex flex-col gap-2 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-slate-950">{course.courseName || course.courseCode}</p>
        <p className="text-xs text-slate-600 tabular-nums">
          {course.courseCode}, {course.year}년{' '}
          {/^\d$/.test(course.semester) ? `${course.semester}학기` : course.semester}, {course.amount}
          {rowUnit(course.row)}
          {course.inProgress && <span> 수강 중</span>}
        </p>
        {course.review && !moved && <p className="text-foreground text-xs">{course.review}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {moved && (
          <button
            type="button"
            onClick={() => onMove(course.id, null)}
            className="text-primary min-h-11 px-2 text-sm underline-offset-4 hover:underline"
          >
            되돌리기
          </button>
        )}
        <NativeSelect
          aria-label={`${course.courseName} 옮길 칸`}
          value={course.row}
          onChange={(event) => onMove(course.id, event.target.value as CertificateRowKey)}
          className="w-56"
        >
          {targets.map((row) => (
            <option key={row.key} value={row.key}>
              {nameOf(row)}
            </option>
          ))}
        </NativeSelect>
      </div>
    </li>
  );
}
