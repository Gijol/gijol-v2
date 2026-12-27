import { useEffect, useMemo, useState } from 'react';
import { NextSeo } from 'next-seo';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { dashboardLayout } from '@/components/layouts/dashboard-runtime';
import { DashboardPageShell, PageHeader } from '@/components/dashboard/page-shell';
import { useDebouncedValue } from '@/lib/hooks/useDebouncedValue';
import { useGraduationStore } from '@/lib/stores/useGraduationStore';
import { Button } from '@components/ui/button';
import { Checkbox } from '@components/ui/checkbox';
import { Input } from '@components/ui/input';
import { Label } from '@components/ui/label';
import { MultiSelect } from '@components/ui/multi-select';
import { NativeSelect } from '@components/ui/native-select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@components/ui/sheet';
import { Skeleton } from '@components/ui/skeleton';
import { getDepartmentDisplayName, getVisibleDepartmentDisplayNames, normalizeAcademicOrgName } from '@const/course-db';
import { CourseDetailSheet } from '@features/course-catalog/components/course-detail-sheet';
import type {
  CourseDiscoveryFacets,
  CourseDiscoveryListItem,
  CourseDiscoveryPage,
} from '@features/course-catalog/discovery';
import { formatCourseTerm } from '@features/course-catalog/offering-view';
import { openRequirementCodes } from '@features/graduation/plan/plan';
import { offeringText, sortTermsNewest } from '@features/course-catalog/term-order';
import { cn } from '@/lib/utils';

const ITEMS_PER_PAGE = 24;
const numberFormat = new Intl.NumberFormat('ko-KR');

const CHOICES = {
  category: {
    label: '이수구분',
    options: { mandatory: '필수, 공통', humanities: '인문사회', science: '기초과학', major: '전공' },
  },
  level: {
    label: '학년',
    options: { '1000': '1학년', '2000': '2학년', '3000': '3학년', '4000': '4학년', other: '기타, 연구' },
  },
  credit: { label: '학점', options: { '1': '1학점', '2': '2학점', '3': '3학점', '4+': '4학점 이상' } },
  program: { label: '과정', options: { undergraduate: '학사', graduate: '대학원' } },
} as const;
type Choice = keyof typeof CHOICES;

type Filters = Record<Choice, string> & {
  terms: string[];
  departments: string[];
  labOnly: boolean;
  moocOnly: boolean;
  mine: boolean;
};
const NO_FILTERS: Filters = {
  category: '',
  level: '',
  credit: '',
  program: '',
  terms: [],
  departments: [],
  labOnly: false,
  moocOnly: false,
  mine: false,
};

function buildParams(
  filters: Filters,
  query: string,
  page: number,
  myCodes: string[],
  major: string,
  minors: string[],
) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(ITEMS_PER_PAGE) });
  if (query) params.set('q', query);
  if (filters.mine) {
    (myCodes.length > 0 ? myCodes : ['__NO_PERSONAL_RECOMMENDATIONS__']).forEach((code) =>
      params.append('courseCode', code),
    );
  }
  (Object.keys(CHOICES) as Choice[]).forEach((key) => filters[key] && params.set(key, filters[key]));
  filters.terms.forEach((term) => params.append('term', term));
  filters.departments.forEach((department) => params.append('department', department));
  if (filters.moocOnly) params.set('moocOnly', 'true');
  if (filters.labOnly) params.set('labOnly', 'true');
  if (major) params.set('userMajor', major);
  minors.forEach((code) => params.append('userMinor', code));
  return params;
}

function CourseRow({ course, onOpen }: { course: CourseDiscoveryListItem; onOpen: () => void }) {
  const department = course.representativeTag ?? getVisibleDepartmentDisplayNames(course.departments)[0];
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="hover:bg-muted grid w-full touch-manipulation grid-cols-[minmax(0,1fr)_auto_1rem] items-center gap-x-2 px-2 py-3 text-left transition-colors duration-100 active:bg-slate-100 md:grid-cols-[6rem_minmax(0,1fr)_10rem_3rem_1rem] md:gap-x-4"
      >
        <span className="text-muted-foreground hidden text-sm md:block">{course.primaryCourseCode}</span>
        <span className="min-w-0">
          <span className="block leading-snug font-bold">{course.displayTitleKo}</span>
          <span className="text-muted-foreground block text-sm">
            <span className="md:hidden">{course.primaryCourseCode}, </span>
            {department ? getDepartmentDisplayName(department) : '학과 정보 없음'}
            <span className="md:hidden">, {offeringText(course.offeringTerms)}</span>
          </span>
        </span>
        <span className="text-muted-foreground hidden text-sm md:block">{offeringText(course.offeringTerms)}</span>
        <span className="text-right text-sm">{course.creditHours}학점</span>
        <ChevronRight aria-hidden="true" className="text-muted-foreground size-4" />
      </button>
    </li>
  );
}

CourseSearchPage.getLayout = dashboardLayout;

export default function CourseSearchPage() {
  const { gradStatus, userMajor, userMinors } = useGraduationStore();
  const [page, setPage] = useState<CourseDiscoveryPage | null>(null);
  const [facets, setFacets] = useState<CourseDiscoveryFacets>({ departments: [], terms: [] });
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);
  const [detail, setDetail] = useState<{ course: CourseDiscoveryListItem; open: boolean } | null>(null);
  const debouncedQuery = useDebouncedValue(query, 300);

  const patch = (next: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...next }));
    setCurrentPage(1);
  };
  const clear = () => {
    setQuery('');
    patch(NO_FILTERS);
  };
  const turnPage = (next: number) => {
    setCurrentPage(next);
    window.scrollTo({ top: 0 });
  };

  const myCodes = useMemo(
    () =>
      Array.from(
        new Set([
          ...openRequirementCodes(gradStatus?.fineGrainedRequirements),
          ...(gradStatus?.allRecommendations ?? gradStatus?.recommendations ?? []).map(({ courseCode }) => courseCode),
        ]),
      ),
    [gradStatus],
  );

  useEffect(() => {
    const controller = new AbortController();
    const params = buildParams(filters, debouncedQuery, currentPage, myCodes, userMajor, userMinors);
    setStatus('loading');
    fetch(`/api/courses/search?${params.toString()}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Course search failed: ${response.status}`);
        return response.json();
      })
      .then((data: CourseDiscoveryPage) => {
        setPage(data);
        setFacets(data.facets);
        setStatus('ready');
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error('Failed to load courses', error);
        setStatus('error');
      });
    return () => controller.abort();
  }, [filters, debouncedQuery, currentPage, myCodes, userMajor, userMinors, attempt]);

  const latestTerm = sortTermsNewest(facets.terms)[0];
  const quick = [
    ...(myCodes.length > 0
      ? [{ label: '내 부족 영역 과목', on: filters.mine, toggle: () => patch({ mine: !filters.mine }) }]
      : []),
    ...(latestTerm
      ? [
          {
            label: `${formatCourseTerm(latestTerm)} 개설`,
            on: filters.terms.length === 1 && filters.terms[0] === latestTerm,
            toggle: () =>
              patch({ terms: filters.terms.length === 1 && filters.terms[0] === latestTerm ? [] : [latestTerm] }),
          },
        ]
      : []),
    {
      label: '전공 강의',
      on: filters.category === 'major',
      toggle: () => patch({ category: filters.category === 'major' ? '' : 'major' }),
    },
    { label: '실습 과목', on: filters.labOnly, toggle: () => patch({ labOnly: !filters.labOnly }) },
  ];

  // 위 단추로 켜고 끄는 조건은 여기서 다시 적지 않는다.
  const applied = [
    ...(Object.keys(CHOICES) as Choice[])
      .filter((key) => filters[key] && !(key === 'category' && filters.category === 'major'))
      .map((key) => ({
        key: key as string,
        label: (CHOICES[key].options as Record<string, string>)[filters[key]],
        remove: { [key]: '' } as Partial<Filters>,
      })),
    ...filters.terms
      .filter((term) => !(filters.terms.length === 1 && term === latestTerm))
      .map((term) => ({
        key: term,
        label: formatCourseTerm(term),
        remove: { terms: filters.terms.filter((item) => item !== term) },
      })),
    ...filters.departments.map((department) => ({
      key: department,
      label: normalizeAcademicOrgName(department),
      remove: { departments: filters.departments.filter((item) => item !== department) },
    })),
    ...(filters.moocOnly ? [{ key: 'mooc', label: 'MOOC', remove: { moocOnly: false } }] : []),
  ];

  const total = page?.totalElements ?? 0;
  const totalPages = page?.totalPages ?? 0;
  const chip =
    'inline-flex min-h-11 shrink-0 touch-manipulation items-center gap-1.5 rounded-lg border px-3.5 text-sm transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97]';

  return (
    <DashboardPageShell>
      <NextSeo title="강의 찾기" description="GIST 개설 강의를 검색하세요" noindex />
      <PageHeader title="강의 찾기" className="mb-5" />

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2"
          />
          <Input
            type="search"
            aria-label="강의 검색"
            name="course-search"
            autoComplete="off"
            placeholder="과목명, 과목번호, 학과"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setCurrentPage(1);
            }}
            className="pl-11"
          />
        </div>
        <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
          <SheetTrigger asChild>
            <Button variant="outline">
              <SlidersHorizontal aria-hidden="true" />
              필터
            </Button>
          </SheetTrigger>
          <SheetContent aria-describedby={undefined} className="flex w-full flex-col sm:max-w-md">
            <SheetHeader>
              <SheetTitle>필터</SheetTitle>
            </SheetHeader>
            <div className="-mx-6 flex-1 space-y-5 overflow-y-auto px-6 py-1">
              {facets.terms.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="filter-terms">개설 학기</Label>
                  <MultiSelect
                    id="filter-terms"
                    ariaLabel="개설 학기"
                    options={sortTermsNewest(facets.terms).map((term) => ({
                      value: term,
                      label: formatCourseTerm(term),
                    }))}
                    selected={filters.terms}
                    onChange={(terms) => patch({ terms })}
                    placeholder="전체"
                    portalled={false}
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="filter-departments">개설 학과</Label>
                <MultiSelect
                  id="filter-departments"
                  ariaLabel="개설 학과"
                  options={facets.departments
                    .filter((department) => getVisibleDepartmentDisplayNames([department]).length > 0)
                    .map((department) => ({ value: department, label: normalizeAcademicOrgName(department) }))}
                  selected={filters.departments}
                  onChange={(departments) => patch({ departments })}
                  placeholder="전체"
                  portalled={false}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                {(Object.keys(CHOICES) as Choice[]).map((key) => (
                  <div key={key} className="space-y-2">
                    <Label htmlFor={`filter-${key}`}>{CHOICES[key].label}</Label>
                    <NativeSelect
                      id={`filter-${key}`}
                      value={filters[key]}
                      onChange={(event) => patch({ [key]: event.target.value })}
                    >
                      <option value="">전체</option>
                      {Object.entries(CHOICES[key].options).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </NativeSelect>
                  </div>
                ))}
              </div>
              <label htmlFor="filter-mooc" className="flex min-h-11 cursor-pointer items-center gap-2">
                <Checkbox
                  id="filter-mooc"
                  checked={filters.moocOnly}
                  onCheckedChange={(checked) => patch({ moocOnly: checked === true })}
                />
                MOOC만 보기
              </label>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => patch(NO_FILTERS)}>
                초기화
              </Button>
              <Button className="flex-1" onClick={() => setFilterOpen(false)}>
                {numberFormat.format(total)}개 보기
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="scrollbar-hide -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
        {quick.map(({ label, on, toggle }) => (
          <button
            key={label}
            type="button"
            aria-pressed={on}
            onClick={toggle}
            className={cn(
              chip,
              on
                ? 'border-primary bg-accent text-primary font-bold'
                : 'border-border hover:border-primary hover:bg-accent',
            )}
          >
            {label}
          </button>
        ))}
        {applied.map(({ key, label, remove }) => (
          <button
            key={key}
            type="button"
            aria-label={`${label} 조건 빼기`}
            onClick={() => patch(remove)}
            className={cn(chip, 'border-primary bg-accent text-primary')}
          >
            {label}
            <X aria-hidden="true" className="size-4" />
          </button>
        ))}
      </div>

      {status === 'error' ? (
        <div role="alert" className="py-16 text-center">
          <p>강의를 불러오지 못했어요.</p>
          <Button variant="outline" className="mt-4" onClick={() => setAttempt((count) => count + 1)}>
            다시 불러오기
          </Button>
        </div>
      ) : !page ? (
        <div role="status" aria-label="강의를 불러오는 중" className="mt-8 space-y-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-14" />
          ))}
        </div>
      ) : total === 0 && status === 'ready' ? (
        <div className="py-16 text-center">
          <p>조건에 맞는 강의가 없어요.</p>
          <Button variant="outline" className="mt-4" onClick={clear}>
            조건 모두 지우기
          </Button>
        </div>
      ) : (
        <div
          aria-busy={status === 'loading'}
          className={cn('mt-6 transition-opacity duration-150', status === 'loading' && 'opacity-60')}
        >
          <p role="status" className="text-muted-foreground mb-2 px-2 text-sm">
            {numberFormat.format(total)}개
          </p>
          <ul className="border-border divide-border divide-y border-y">
            {page.content.map((course) => (
              <CourseRow key={course.courseId} course={course} onOpen={() => setDetail({ course, open: true })} />
            ))}
          </ul>
          {totalPages > 1 && (
            <nav aria-label="쪽" className="mt-6 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                size="icon"
                aria-label="이전 쪽"
                onClick={() => turnPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <span className="min-w-16 text-center">
                {currentPage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                aria-label="다음 쪽"
                onClick={() => turnPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </nav>
          )}
        </div>
      )}

      <CourseDetailSheet
        course={detail?.course ?? null}
        open={detail?.open ?? false}
        onOpenChange={(open) => setDetail((current) => current && { ...current, open })}
      />
    </DashboardPageShell>
  );
}
