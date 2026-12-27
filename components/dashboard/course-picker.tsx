import { useEffect, useRef, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { Button } from '@components/ui/button';
import { Input } from '@components/ui/input';
import { Skeleton } from '@components/ui/skeleton';
import type { RecommendationItem } from '@features/graduation/data';
import { isRepeatable, type PlanCourse, type PlanSlot } from '@features/graduation/plan/plan';
import { useCandidates } from '@features/graduation/plan/candidates';

type CoursePickerProps = {
  slot: PlanSlot;
  recommendations: readonly RecommendationItem[];
  takenCodes: ReadonlySet<string>;
  /** 이미 담은 과목번호와 그 학기 */
  plannedIn: ReadonlyMap<string, string>;
  onPick: (course: PlanCourse) => void;
  onPreview?: (course: PlanCourse | null) => void;
};

const SEARCH_FROM = 8;

export function CoursePicker({ slot, recommendations, takenCodes, plannedIn, onPick, onPreview }: CoursePickerProps) {
  const [query, setQuery] = useState('');
  const { source } = slot;
  const { courses, total, status, retry } = useCandidates({ source, recommendations, takenCodes, query });
  const searchable = source.anyCourse || total >= SEARCH_FROM;

  return (
    <div className="flex min-h-0 flex-1 flex-col" onMouseLeave={() => onPreview?.(null)}>
      {searchable && (
        <div className="relative mb-2 shrink-0">
          <Search
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2"
          />
          <Input
            type="search"
            aria-label="과목명이나 과목번호로 찾기"
            placeholder="과목명이나 과목번호"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-10"
          />
        </div>
      )}
      <p role="status" className="sr-only">
        {status === 'ready' ? `과목 ${courses.length}개` : ''}
      </p>
      {status === 'error' ? (
        <div className="py-8 text-center">
          <p>과목을 불러오지 못했어요.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={retry}>
            다시 불러오기
          </Button>
        </div>
      ) : status === 'loading' && total === 0 ? (
        <div className="space-y-2 py-1">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-14" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center">
          {query ? `‘${query}’ 과목이 없어요.` : '넣을 수 있는 과목을 찾지 못했어요.'}
        </p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {courses.map((course) => {
            const planned = isRepeatable(course.courseCode) ? undefined : plannedIn.get(course.courseCode);
            const body = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block leading-snug">{course.courseName}</span>
                  <span className="text-muted-foreground text-sm">
                    {[course.courseCode, `${course.credit}학점`, course.offering].filter(Boolean).join(', ')}
                  </span>
                </span>
                {planned ? (
                  <span className="text-sm">{planned}에 담음</span>
                ) : (
                  <Plus aria-hidden="true" className="text-primary size-5 shrink-0" />
                )}
              </>
            );
            return (
              <li key={course.courseCode} className="border-border border-b last:border-0">
                {planned ? (
                  <div className="text-muted-foreground flex min-h-16 items-center gap-3 px-2 py-2">{body}</div>
                ) : (
                  <button
                    type="button"
                    aria-label={`${course.courseName}, ${course.courseCode}, ${course.credit}학점 담기`}
                    // 담으면 같은 자리에 다음 칸의 목록이 뜬다. 두 번 눌러도 하나만 담는다.
                    onClick={(event) => event.detail < 2 && onPick(course)}
                    onMouseEnter={() => onPreview?.(course)}
                    onFocus={() => onPreview?.(course)}
                    onBlur={() => onPreview?.(null)}
                    className="hover:bg-accent flex min-h-16 w-full touch-manipulation items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors duration-100 focus-visible:-outline-offset-2 active:bg-blue-100"
                  >
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** 넓은 화면에서는 졸업 요건이 있던 자리에 뜬다. */
export function PickerPanel({
  title,
  focusKey,
  onClose,
  children,
}: {
  title: string;
  /** 바뀔 때마다 키보드 위치를 이 창으로 옮긴다. */
  focusKey: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), [focusKey]);

  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-label={`${title} 과목 고르기`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
      className="border-foreground flex max-h-[calc(100dvh-3rem)] flex-col rounded-xl border p-4 outline-none"
    >
      <div className="mb-2 flex items-center gap-2">
        <h2 className="flex-1 pl-1 text-lg font-bold">{title}</h2>
        <Button variant="ghost" size="icon" aria-label="과목 고르기 닫기" onClick={onClose}>
          <X aria-hidden="true" />
        </Button>
      </div>
      {children}
    </aside>
  );
}
