import { useEffect, useRef, useState } from 'react';
import { Button } from '@components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@components/ui/sheet';
import { Skeleton } from '@components/ui/skeleton';
import { HandbookLink } from '@components/dashboard/handbook-link';
import { getVisibleDepartmentDisplayNames } from '@const/course-db';
import type { CourseDiscoveryListItem } from '../discovery';
import { formatCourseTerm } from '../offering-view';
import type { CourseCatalogSearchItem } from '../search';
import { sortTermsNewest } from '../term-order';

type Offering = CourseCatalogSearchItem['offeringGroups'][number];
type Listing = CourseCatalogSearchItem['manualListings'][number];

function OfferingRow({ offering }: { offering: Offering }) {
  const times = offering.meetingBadges.map((badge) =>
    [badge.label.split(' ')[0], `${badge.start}~${badge.end}`, badge.room].filter(Boolean).join(' '),
  );
  const capacity = offering.capacityStatus === 'pending' || !offering.capacity ? null : `정원 ${offering.capacity}명`;
  return (
    <li className="py-3">
      <p>
        {[offering.section && `${offering.section}분반`, offering.instructors.join(', ') || '교수 미정']
          .filter(Boolean)
          .join(', ')}
        {offering.program === 'graduate' && ' (대학원)'}
      </p>
      <p className="text-muted-foreground text-sm">
        {[times.join(', ') || '시간 미정', capacity].filter(Boolean).join(' / ')}
      </p>
    </li>
  );
}

function OfferingsByTerm({ offerings }: { offerings: readonly Offering[] }) {
  const terms = sortTermsNewest(Array.from(new Set(offerings.map((offering) => offering.term))));
  return (
    <div className="border-border divide-border divide-y border-y">
      {terms.map((term, index) => {
        const own = offerings
          .filter((offering) => offering.term === term)
          .sort((a, b) => a.section.localeCompare(b.section, 'ko', { numeric: true }));
        return (
          // 가장 최근 학기만 펼쳐 둔다.
          <details key={term} open={index === 0}>
            <summary className="hover:bg-muted min-h-12 px-1 py-3 transition-colors">
              <strong>{formatCourseTerm(term)}</strong>
              <span className="text-muted-foreground ml-2 text-sm">{own.length}개 분반</span>
            </summary>
            <ul className="divide-border divide-y pb-2 pl-5">
              {own.map((offering) => (
                <OfferingRow key={offering.offeringGroupId} offering={offering} />
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}

function ManualHistory({ listings }: { listings: readonly Listing[] }) {
  const sorted = [...listings].sort(
    (a, b) => b.academicYear - a.academicYear || a.courseCode.localeCompare(b.courseCode),
  );
  return (
    <details>
      <summary className="font-bold">학사편람에 실린 해</summary>
      <ul className="border-border divide-border mt-2 divide-y border-y">
        {sorted.map((listing) => (
          <li key={listing.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 text-sm">
            <span>
              {listing.courseCode}
              {listing.credits !== undefined && `, ${listing.credits}학점`}
            </span>
            {listing.page ? (
              <HandbookLink year={listing.academicYear} page={listing.page} />
            ) : (
              <span className="text-muted-foreground">{listing.academicYear} 편람</span>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** 목록에서 누른 과목의 분반과 설명. 목록이 이미 보여준 것은 제목 아래 한 줄로만 남긴다. */
export function CourseDetailSheet({
  course,
  open,
  onOpenChange,
}: {
  course: Pick<CourseDiscoveryListItem, 'courseId' | 'displayTitleKo' | 'primaryCourseCode' | 'creditHours'> | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [detail, setDetail] = useState<CourseCatalogSearchItem | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const loadedId = useRef<string | null>(null);

  useEffect(() => {
    if (!open || !course || loadedId.current === course.courseId) return;
    const controller = new AbortController();
    setDetail(null);
    setFailed(false);
    fetch(`/api/courses/detail?courseId=${encodeURIComponent(course.courseId)}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Course detail failed: ${response.status}`);
        return response.json();
      })
      .then((data: CourseCatalogSearchItem) => {
        loadedId.current = course.courseId;
        setDetail(data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error('Failed to load course detail', error);
          setFailed(true);
        }
      });
    return () => controller.abort();
  }, [course, open, attempt]);

  const aliases = detail?.aliasCodes.filter((code) => code !== detail.primaryCourseCode) ?? [];
  const facts = detail
    ? [
        detail.lectureHours > 0 && `강의 ${detail.lectureHours}시간`,
        detail.labHours > 0 && `실습 ${detail.labHours}시간`,
        getVisibleDepartmentDisplayNames(detail.departments).slice(0, 8).join(', '),
      ].filter(Boolean)
    : [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        {course && (
          <>
            <SheetHeader className="mb-6">
              <SheetTitle>{course.displayTitleKo}</SheetTitle>
              <SheetDescription>
                {course.primaryCourseCode}, {course.creditHours}학점
              </SheetDescription>
            </SheetHeader>
            {failed ? (
              <div role="alert">
                <p>강의 정보를 불러오지 못했어요.</p>
                <Button variant="outline" className="mt-4" onClick={() => setAttempt((count) => count + 1)}>
                  다시 불러오기
                </Button>
              </div>
            ) : !detail ? (
              <div role="status" aria-label="강의 정보를 불러오는 중" className="space-y-3">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-40" />
              </div>
            ) : (
              <div className="space-y-8">
                {(facts.length > 0 || aliases.length > 0) && (
                  <div className="text-sm">
                    <p>{facts.join(' / ')}</p>
                    {aliases.length > 0 && (
                      <p className="text-muted-foreground mt-1">같은 과목으로 인정: {aliases.join(', ')}</p>
                    )}
                  </div>
                )}
                {detail.description && (
                  <p className="leading-relaxed text-pretty whitespace-pre-wrap">{detail.description}</p>
                )}
                <section aria-labelledby="offerings-title">
                  <h3 id="offerings-title" className="mb-2 font-bold">
                    개설 분반
                  </h3>
                  {detail.offeringGroups.length > 0 ? (
                    <OfferingsByTerm offerings={detail.offeringGroups} />
                  ) : (
                    <p className="text-muted-foreground text-sm">시간표에서 찾은 분반이 없어요.</p>
                  )}
                  {detail.offeringGroups.some((offering) => offering.program === 'graduate') && (
                    <p className="text-muted-foreground mt-2 text-sm">
                      대학원 과목은 졸업학점에 들어가지만 평점 계산에서는 빠져요.{' '}
                      <HandbookLink year={2026} page={208} />
                    </p>
                  )}
                </section>
                {detail.manualListings.length > 0 && <ManualHistory listings={detail.manualListings} />}
              </div>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
