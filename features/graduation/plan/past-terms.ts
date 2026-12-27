import type { UserStatusType } from '@lib/types/index';
import { buildCourseListWithPeriod, isEarnedCreditCourse } from '@utils/course/analytics';
import { isRegularSemester } from '@utils/course/semester';
import { inferEntryYear } from '@utils/graduation/grad-status-helper';
import { termLabel, type PlanCourse } from './plan';

export type PastTerm = {
  id: string;
  label: string;
  credits: number;
  /** 다닌 학기로 세는 정규학기. 휴학한 학기는 성적표에 없고 계절학기는 세지 않는다. */
  regular: boolean;
  inProgress: boolean;
  courses: PlanCourse[];
};

function otherLabel(year: number, semester: string, beforeEntry: boolean): string {
  if (!(year > 0)) return '학기 미정';
  if (beforeEntry) return '입학 전';
  return isRegularSemester(semester) ? `${year} ${semester}` : `${year} ${semester.replace(/학기$/, '')}`;
}

export function buildPastTerms(
  parsed: UserStatusType | null,
  entryYear: number | null = parsed ? inferEntryYear(parsed) : null,
): PastTerm[] {
  let regular = 0;
  return buildCourseListWithPeriod(parsed).map(({ year, semester_str: semester, userTakenCourseList }): PastTerm => {
    const courses = (userTakenCourseList ?? []) as unknown as (PlanCourse & { grade?: string | null })[];
    // 입학하기 전에 들어 인정받은 과목과 모두 수강 취소한 학기는 다닌 학기가 아니다.
    const beforeEntry = entryYear !== null && year > 0 && year < entryYear;
    const withdrawn = courses.every((c) => /^w$/i.test(String(c.grade ?? '').trim()));
    const counts = year > 0 && isRegularSemester(semester) && !beforeEntry && !withdrawn;
    if (counts) regular += 1;
    return {
      id: `${year}-${semester}`,
      label: counts ? termLabel(regular) : otherLabel(year, semester, beforeEntry),
      credits: courses.reduce((total, c) => (isEarnedCreditCourse(c) ? total + (Number(c.credit) || 0) : total), 0),
      regular: counts,
      inProgress: courses.some((c) => !String(c.grade ?? '').trim()),
      courses,
    };
  });
}

export const countRegularTerms = (terms: readonly PastTerm[]): number => terms.filter((term) => term.regular).length;
