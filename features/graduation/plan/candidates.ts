import { useEffect, useState } from 'react';
import { offeringText } from '@features/course-catalog/term-order';
import type { RecommendationItem } from '@features/graduation/data';
import { useDebouncedValue } from '@hooks/useDebouncedValue';
import type { CourseSource, PlanCourse } from './plan';

export type Candidate = PlanCourse & { aliasCodes?: readonly string[]; offering?: string };

async function search(params: URLSearchParams, signal: AbortSignal): Promise<Candidate[]> {
  params.set('program', 'undergraduate');
  const response = await fetch(`/api/courses/search?${params}`, { signal });
  if (!response.ok) throw new Error(`course search failed: ${response.status}`);
  const { content } = await response.json();
  return content.map((course: any) => ({
    courseCode: course.primaryCourseCode,
    courseName: course.displayTitleKo || course.displayTitleEn,
    credit: Number(course.creditHours) || 0,
    aliasCodes: course.aliasCodes,
    offering: offeringText(course.offeringTerms ?? []),
  }));
}

function fromRecommendations(source: CourseSource, recommendations: readonly RecommendationItem[]): Candidate[] {
  const exact = recommendations.filter((item) => source.requirementId && item.requirementId === source.requirementId);
  const items = exact.length > 0 ? exact : recommendations.filter((item) => item.categoryKey === source.categoryKey);
  return items.map(({ courseCode, courseName, credit }) => ({ courseCode, courseName, credit }));
}

async function load(
  source: CourseSource,
  recommendations: readonly RecommendationItem[],
  query: string,
  signal: AbortSignal,
): Promise<Candidate[]> {
  if (source.courses) return source.courses;
  if (source.codes?.length)
    return search(new URLSearchParams(source.codes.map((code) => ['courseCode', code])), signal);
  if (source.anyCourse && query) return search(new URLSearchParams({ q: query, pageSize: '40' }), signal);

  const recommended = fromRecommendations(source, recommendations);
  const { prefix } = source;
  if (!prefix) return recommended;
  // 앞자리만으로 찾으면 다른 과목이 너무 많이 섞이므로 학년 자리까지 붙여 나눠 찾는다.
  const queries = /\d$/.test(prefix) ? [prefix] : [1, 2, 3, 4].map((level) => prefix + level);
  const listed = await Promise.all(queries.map((q) => search(new URLSearchParams({ q, pageSize: '100' }), signal)));
  const own = listed.flatMap((courses, index) =>
    courses.flatMap((course) => {
      const code = [course.courseCode, ...(course.aliasCodes ?? [])].find((c) => c.startsWith(queries[index]));
      return code ? [{ ...course, courseCode: code }] : [];
    }),
  );
  const offerings = new Map(own.map((course) => [course.courseCode, course.offering]));
  return [...recommended.map((course) => ({ ...course, offering: offerings.get(course.courseCode) })), ...own];
}

/** 칸에 넣을 수 있는 과목. 이미 들은 과목은 뺀다. */
export function useCandidates({
  source,
  recommendations,
  takenCodes,
  query,
}: {
  source: CourseSource;
  recommendations: readonly RecommendationItem[];
  takenCodes: ReadonlySet<string>;
  query: string;
}) {
  const remoteQuery = useDebouncedValue(source.anyCourse ? query.trim() : '', 200);
  const [state, setState] = useState<{ status: 'loading' | 'ready' | 'error'; courses: Candidate[] }>({
    status: 'loading',
    courses: [],
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((previous) => ({ ...previous, status: 'loading' }));
    load(source, recommendations, remoteQuery, controller.signal)
      .then((found) => {
        const seen = new Set<string>();
        const courses = found.filter(({ courseCode, aliasCodes = [] }) => {
          if (seen.has(courseCode) || [courseCode, ...aliasCodes].some((code) => takenCodes.has(code))) return false;
          seen.add(courseCode);
          return true;
        });
        setState({ status: 'ready', courses });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error', courses: [] });
      });
    return () => controller.abort();
  }, [source, recommendations, takenCodes, remoteQuery, attempt]);

  const needle = query.trim().toLowerCase();
  const courses =
    source.anyCourse || !needle
      ? state.courses
      : state.courses.filter((course) => `${course.courseName} ${course.courseCode}`.toLowerCase().includes(needle));
  return { ...state, courses, total: state.courses.length, retry: () => setAttempt((value) => value + 1) };
}
