import React, { useEffect, useRef, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import type { RoadmapCourseCandidate } from '@/features/course-catalog/roadmap';
import { fetchRoadmapCourseCandidates } from '@/features/roadmap/course-candidates';

/** 누르거나 끌어서 로드맵에 놓을 과목 목록 */
export function RoadmapSidebar({ onAdd }: { onAdd: (course: RoadmapCourseCandidate) => void }) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [courses, setCourses] = useState<RoadmapCourseCandidate[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const hasMore = page < totalPages;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setFailed(false);
    fetchRoadmapCourseCandidates(debouncedQuery, page, controller.signal)
      .then((result) => {
        setCourses((current) => (page === 1 ? result.content : [...current, ...result.content]));
        setTotalPages(result.totalPages);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [debouncedQuery, page, attempt]);

  useEffect(() => {
    if (!loadMoreRef.current || !hasMore || isLoading) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setPage((current) => current + 1);
    });
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasMore, isLoading]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative shrink-0 pb-3">
        <Search
          aria-hidden="true"
          className="text-muted-foreground pointer-events-none absolute top-3.5 left-3 size-4"
        />
        <Input
          aria-label="과목 검색"
          autoComplete="off"
          placeholder="과목명, 과목번호"
          className="pl-9"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="border-border min-h-0 flex-1 overflow-y-auto overscroll-contain border-t">
        <ul className="divide-border divide-y">
          {courses.map((course) => (
            <li key={course.courseId}>
              <button
                type="button"
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData('application/reactflow/course', JSON.stringify(course));
                  event.dataTransfer.effectAllowed = 'move';
                }}
                onClick={() => onAdd(course)}
                className="hover:bg-muted active:bg-accent flex min-h-14 w-full items-center gap-3 px-2 py-2 text-left transition-colors"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{course.displayTitleKo}</span>
                  <span className="text-muted-foreground block text-sm">
                    {course.primaryCourseCode}, {course.creditHours}학점
                  </span>
                </span>
                <Plus aria-hidden="true" className="text-primary size-4 shrink-0" />
              </button>
            </li>
          ))}
        </ul>
        {isLoading && (
          <div role="status" aria-label="과목을 불러오는 중" className="space-y-2 pt-2">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        )}
        {failed && (
          <div role="alert" className="flex flex-col items-center gap-3 py-10">
            <p>과목을 불러오지 못했어요.</p>
            <Button variant="outline" size="sm" onClick={() => setAttempt((count) => count + 1)}>
              다시 불러오기
            </Button>
          </div>
        )}
        {!isLoading && !failed && courses.length === 0 && (
          <p className="text-muted-foreground py-10 text-center">찾는 과목이 없어요.</p>
        )}
        <div ref={loadMoreRef} className="h-px" />
      </div>
    </div>
  );
}
