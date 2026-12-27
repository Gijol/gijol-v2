import { ChevronDown } from 'lucide-react';
import type { CourseListWithPeriod } from '@utils/status';
import { sumEarnedCredits } from '@utils/course/credits';

const HIDDEN = '•••';

/** 학기마다 한 줄. 열면 과목별 성적이 보인다. */
export default function CourseMyTerms({
  data,
  gradesVisible,
}: {
  data: CourseListWithPeriod[];
  gradesVisible: boolean;
}) {
  return (
    <ul className="border-border divide-border divide-y border-y">
      {[...data].reverse().map((term, index) => {
        const courses = term.userTakenCourseList ?? [];
        return (
          <li key={`${term.year}-${term.semester_str}`}>
            <details className="group" open={index === 0}>
              <summary className="hover:bg-muted grid min-h-14 grid-cols-[minmax(0,1fr)_4rem_4rem_1.25rem] items-center gap-3 px-2 transition-colors [&::-webkit-details-marker]:hidden">
                <strong>
                  {term.year}년 {term.semester_str}
                </strong>
                <span className="text-muted-foreground text-right text-sm">{sumEarnedCredits(courses)}학점</span>
                <span className="text-right font-bold">
                  {gradesVisible ? (term.grade > 0 ? term.grade.toFixed(2) : '-') : HIDDEN}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className="text-muted-foreground size-5 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <ul className="px-2 pb-4">
                {courses.map((course, courseIndex) => (
                  <li
                    key={`${course.courseCode}-${courseIndex}`}
                    className="grid grid-cols-[minmax(0,1fr)_4rem_4rem_1.25rem] items-baseline gap-3 py-1.5 text-sm"
                  >
                    <span className="min-w-0">
                      {course.courseName || '과목명 없음'}
                      <span className="text-muted-foreground ml-2">{course.courseCode}</span>
                    </span>
                    <span className="text-muted-foreground text-right">{course.credit || 0}학점</span>
                    <span className="text-right">{gradesVisible ? course.grade || '수강 중' : HIDDEN}</span>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
