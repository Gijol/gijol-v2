import { useEffect, useMemo, useState } from 'react';
import type { CourseDiscoveryPage } from '@features/course-catalog/discovery';
import type { PlanCourse } from './plan';

const known = new Map<string, PlanCourse>();

/** 과목번호의 이름과 학점을 강의 목록에서 찾는다. 찾지 못해도 화면은 과목번호로 그대로 쓸 수 있다. */
export function useCourseNames(codes: readonly string[]): ReadonlyMap<string, PlanCourse> {
  const [version, setVersion] = useState(0);
  const missing = codes.filter((code) => !known.has(code)).join(',');

  useEffect(() => {
    if (!missing) return;
    const controller = new AbortController();
    const wanted = missing.split(',');
    const params = new URLSearchParams({ pageSize: '100' });
    wanted.forEach((code) => params.append('courseCode', code));
    fetch(`/api/courses/search?${params.toString()}`, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<CourseDiscoveryPage>) : Promise.reject()))
      .then(({ content }) => {
        wanted.forEach((code) => {
          const course = content.find((item) => item.primaryCourseCode === code || item.aliasCodes.includes(code));
          if (course)
            known.set(code, { courseCode: code, courseName: course.displayTitleKo, credit: course.creditHours });
        });
        setVersion((current) => current + 1);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [missing]);

  // 새 이름을 받으면 새 Map을 넘겨 계획을 다시 그린다.
  return useMemo(() => new Map(known), [version]);
}
