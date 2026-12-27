import { ChevronRight } from 'lucide-react';
import { PenCheck } from '@/components/brand/pen';
import { useGraduationStore } from '@/lib/stores/useGraduationStore';
import { isRoadmapCourseCompleted } from './completion';
import { SEMESTERS } from './layout';
import { useRoadmapContext } from './RoadmapContext';
import type { CourseNodeType } from './types';

/** 휴대폰에서는 넓은 그림 대신 학기 차례로 읽는다. */
export function RoadmapList({ nodes }: { nodes: CourseNodeType[] }) {
  const { setSelectedCourse, setSheetOpen } = useRoadmapContext();
  const takenCourses = useGraduationStore((state) => state.takenCourses);
  const courses = nodes.filter((node) => node.type !== 'semesterHeader');
  const groups = [...SEMESTERS, '']
    .map((semester) => ({
      semester,
      own: courses.filter(({ data }) =>
        semester ? data.semester === semester : !SEMESTERS.includes(data.semester ?? ''),
      ),
    }))
    .filter(({ own }) => own.length > 0);

  return (
    <div className="h-full space-y-8 overflow-y-auto px-5 py-6">
      {groups.map(({ semester, own }) => (
        <section key={semester}>
          <h2 className="mb-2 font-bold">
            {semester ? `${semester[0]}학년 ${semester[2]}학기` : '학기가 정해지지 않은 과목'}
          </h2>
          <ul className="border-border divide-border divide-y border-y">
            {own.map(({ id, data }) => {
              const content = (
                <>
                  <span className="min-w-0 flex-1">
                    {data.label}
                    <span className="text-muted-foreground block text-sm">
                      {[data.category, `${data.credits}학점`].join(', ')}
                    </span>
                  </span>
                  {isRoadmapCourseCompleted(data, takenCourses) && <PenCheck label="들은 과목" className="size-6" />}
                  {data.catalog && <ChevronRight aria-hidden="true" className="text-muted-foreground size-4" />}
                </>
              );
              const row = 'flex min-h-14 w-full items-center gap-3 py-2 text-left';
              return (
                <li key={id}>
                  {data.catalog ? (
                    <button
                      type="button"
                      className={`${row} active:bg-muted transition-colors`}
                      onClick={() => {
                        setSelectedCourse(data);
                        setSheetOpen(true);
                      }}
                    >
                      {content}
                    </button>
                  ) : (
                    <div className={row}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
