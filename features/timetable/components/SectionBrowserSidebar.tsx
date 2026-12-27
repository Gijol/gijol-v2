import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import {
  projectSectionBrowsingItems,
  type SectionBrowsingInteractionAdapter,
} from '@/features/timetable/section-browsing-adapters';
import { useTimetableSectionBrowser } from '@/features/timetable/hooks/useTimetableSectionBrowser';
import type { SectionProgramLevel } from '@/features/timetable/section-browsing';
import { CourseSectionItem } from './CourseSectionItem';
import { formatCourseTerm } from '@/features/course-catalog/offering-view';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getDefaultTimetableSource } from '@/features/course-catalog/timetable-sources';
import { useGraduationPlanStore } from '@/lib/stores/graduation-plan.store';
import { MultiSelect, type Option } from '@/components/ui/multi-select';
import { Search, X } from 'lucide-react';

const NUMBER_FORMAT = new Intl.NumberFormat('ko-KR');

interface SectionBrowserSidebarProps {
  term: string;
  interaction: SectionBrowsingInteractionAdapter;
  className?: string;
}

function getDepartmentQuery(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value.filter(Boolean);
  return value ? [value] : [];
}

function equalSelections(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

export function SectionBrowserSidebar({ term, interaction, className }: SectionBrowserSidebarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(() => (typeof router.query.q === 'string' ? router.query.q : ''));
  const [debouncedQuery, setDebouncedQuery] = useState(query.trim());
  const [departments, setDepartments] = useState(() => getDepartmentQuery(router.query.department));
  const [programLevel, setProgramLevel] = useState<Exclude<SectionProgramLevel, 'all'>>(() =>
    router.query.level === 'graduate' ? 'graduate' : 'undergraduate',
  );
  const picks = useGraduationPlanStore((state) => state.picks);
  const plannedCourses = useMemo(
    () =>
      // 앞으로 들을 과목이므로 지난 학기 시간표에서는 보여주지 않는다.
      term === getDefaultTimetableSource().term
        ? Array.from(new Map(Object.values(picks).map((course) => [course.courseCode, course])).values())
        : [],
    [picks, term],
  );
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => window.clearTimeout(timeout);
  }, [query]);

  const browser = useTimetableSectionBrowser(term, debouncedQuery, departments, programLevel);
  const departmentOptions: Option[] = useMemo(
    () => browser.departments.map((department) => ({ label: department, value: department })),
    [browser.departments],
  );

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
  }, [debouncedQuery, departments, programLevel]);

  useEffect(() => {
    if (!router.isReady) return;
    const currentQuery = typeof router.query.q === 'string' ? router.query.q : '';
    const currentDepartments = getDepartmentQuery(router.query.department);
    const currentLevel = router.query.level === 'graduate' ? 'graduate' : 'undergraduate';
    if (
      currentQuery === debouncedQuery &&
      equalSelections(currentDepartments, departments) &&
      currentLevel === programLevel
    ) {
      return;
    }

    const nextQuery = { ...router.query };
    if (debouncedQuery) nextQuery.q = debouncedQuery;
    else delete nextQuery.q;
    if (departments.length > 0) nextQuery.department = departments;
    else delete nextQuery.department;
    if (programLevel === 'graduate') nextQuery.level = 'graduate';
    else delete nextQuery.level;

    void router.replace({ pathname: router.pathname, query: nextQuery }, undefined, { shallow: true, scroll: false });
  }, [debouncedQuery, departments, programLevel, router]);

  useEffect(() => {
    if (!browser.hasLoadedDepartmentOptions) return;
    const validDepartments = departments.filter((department) => browser.departments.includes(department));
    if (!equalSelections(validDepartments, departments)) setDepartments(validDepartments);
  }, [browser.departments, browser.hasLoadedDepartmentOptions, departments]);

  const items = useMemo(
    () => projectSectionBrowsingItems(browser.sections, interaction),
    [browser.sections, interaction.scheduledSpans, interaction.selectedSectionKeys],
  );

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const target = event.currentTarget;
    const isNearBottom = target.scrollHeight - target.scrollTop - target.clientHeight < 100;
    if (isNearBottom && browser.hasNextPage && !browser.isFetchingNextPage) void browser.loadMore();
  };

  const plannedNotOffered = plannedCourses.find((course) => course.courseCode === query && departments.length === 0);
  const hasFilter = Boolean(query) || departments.length > 0;

  return (
    <div className={cn('flex h-full w-full min-w-0 flex-col', className)}>
      <div className="shrink-0 space-y-2 pb-3">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
          <Input
            aria-label="강의 검색"
            name="course-search"
            autoComplete="off"
            placeholder="과목명, 과목번호, 교수"
            className="pl-9"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        {plannedCourses.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="내 졸업에서 담은 과목">
            <span className="text-muted-foreground mr-1 text-sm">담아 둔 과목</span>
            {plannedCourses.map((course) => (
              <button
                key={course.courseCode}
                type="button"
                aria-pressed={query === course.courseCode}
                onClick={() => setQuery(query === course.courseCode ? '' : course.courseCode)}
                className="border-border aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-primary hover:bg-muted min-h-11 max-w-full truncate rounded-lg border px-2.5 text-sm transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97] pointer-fine:min-h-9"
              >
                {course.courseName}
              </button>
            ))}
          </div>
        )}
        <div className="flex min-w-0 items-center gap-2">
          <div
            className="border-border grid shrink-0 grid-cols-2 gap-1 rounded-lg border p-1"
            role="group"
            aria-label="과정"
          >
            {(
              [
                ['undergraduate', '학부'],
                ['graduate', '대학원'],
              ] as const
            ).map(([level, label]) => (
              <button
                key={level}
                type="button"
                aria-pressed={programLevel === level}
                onClick={() => setProgramLevel(level)}
                className="text-muted-foreground aria-pressed:bg-accent aria-pressed:text-primary h-11 rounded-md px-3 text-sm transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97] aria-pressed:font-bold pointer-fine:h-9"
              >
                {label}
              </button>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <MultiSelect
              options={departmentOptions}
              selected={departments}
              onChange={setDepartments}
              placeholder="모든 학과"
              searchPlaceholder="학과 검색"
              optionName="학과"
              ariaLabel="학과 필터"
            />
          </div>
          {hasFilter && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="검색 조건 지우기"
              title="검색 조건 지우기"
              onClick={() => {
                setQuery('');
                setDepartments([]);
              }}
            >
              <X aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {browser.isLoading ? '검색 중' : `${NUMBER_FORMAT.format(browser.totalElements)}개 분반`}
      </p>
      <div
        ref={scrollContainerRef}
        className="border-border min-h-0 w-full flex-1 overflow-y-auto overscroll-contain border-t"
        onScroll={handleScroll}
        aria-busy={browser.isLoading || browser.isFetchingNextPage}
      >
        {browser.isLoading ? (
          <div className="space-y-2 pt-3">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-20" />
            ))}
          </div>
        ) : browser.error ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center" role="alert">
            <p>강의를 불러오지 못했어요.</p>
            <Button variant="outline" size="sm" onClick={() => void browser.refetch()}>
              다시 불러오기
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="text-muted-foreground py-12 text-center">
            {plannedNotOffered
              ? `‘${plannedNotOffered.courseName}’ 강의는 ${formatCourseTerm(term)}에 없어요.`
              : `조건에 맞는 ${programLevel === 'graduate' ? '대학원' : '학부'} 강의가 없어요.`}
          </p>
        ) : (
          items.map(({ section, sectionKey, isAdded, isConflict }, index) => (
            <CourseSectionItem
              key={sectionKey}
              section={section}
              isAdded={isAdded}
              isConflict={isConflict}
              onAdd={() => interaction.add(section)}
              onRemove={() => interaction.remove(section)}
              onMouseEnter={() => interaction.preview(section)}
              onMouseLeave={() => interaction.preview(null)}
              hideBorder={index === items.length - 1 && !browser.hasNextPage}
            />
          ))
        )}
        {browser.isFetchingNextPage && <Skeleton className="mt-2 h-20" />}
      </div>
    </div>
  );
}
