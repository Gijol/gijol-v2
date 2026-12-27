import type { UserStatusType } from '@lib/types/index';
import type { CourseListWithPeriod } from '@utils/status';
import type { CourseWithGradeStatusType } from '@lib/types/score-status';
import type { HasGradeAndCredit } from './credits';
import { normalizeSemester, semesterOrder } from './semester';

export { isEarnedCreditCourse, sumEarnedCredits } from './credits';
export type { HasGradeAndCredit } from './credits';

const GRADE_POINT_45: Record<string, number> = {
  'A+': 4.5,
  A0: 4.0,
  A: 4.0,
  'B+': 3.5,
  B0: 3.0,
  B: 3.0,
  'C+': 2.5,
  C0: 2.0,
  C: 2.0,
  'D+': 1.5,
  D0: 1.0,
  D: 1.0,
  F: 0,
  P: NaN,
  NP: NaN,
  S: NaN,
  U: NaN,
};

const gradePoint = (grade: unknown): number =>
  GRADE_POINT_45[
    String(grade ?? '')
      .trim()
      .toUpperCase()
  ];

type HasCourseCode = {
  courseCode?: string | null;
};

/**
 * 2025 GIST academic handbook, p.195:
 * grade averages are truncated at the third decimal place (two decimals kept).
 * The small epsilon only neutralizes binary floating-point noise at exact
 * hundredth boundaries (for example, 2.30 represented as 2.299999...).
 */
export function truncateGradeAverage(value: number): number {
  return Math.trunc((value + 1e-10) * 100) / 100;
}

export function calcAverageGrade<T extends HasGradeAndCredit>(courses: T[]): number | null {
  const graded = courses.filter((c) => {
    if (c.creditRecognition) return false; // Manual p.208: transferred grades are excluded from GPA.
    return Number.isFinite(gradePoint(c.grade)); // P, S, W처럼 평점이 없는 성적은 뺀다.
  });

  if (!graded.length) return null;

  let totalPoints = 0;
  let totalCredits = 0;

  graded.forEach((c) => {
    const cr = Number(c.credit) || 0;
    totalPoints += gradePoint(c.grade) * cr;
    totalCredits += cr;
  });

  if (!totalCredits) return null;

  return truncateGradeAverage(totalPoints / totalCredits);
}

export function calcAverageGradeForCourseCodes<T extends HasGradeAndCredit & HasCourseCode>(
  courses: T[],
  courseCodes: Iterable<string>,
): number | null {
  const includedCodes = new Set(Array.from(courseCodes, (code) => String(code).trim().toUpperCase()).filter(Boolean));

  return calcAverageGrade(
    courses.filter((course) =>
      includedCodes.has(
        String(course.courseCode ?? '')
          .trim()
          .toUpperCase(),
      ),
    ),
  );
}

type ParsedCourseRow = {
  year: number;
  semester: string;
  credit: number;
  grade?: string | null;
  courseCode?: string;
  courseName?: string;
  courseType?: string;
  [key: string]: any;
};

// UserStatusType -> CourseListWithPeriod[]
export function buildCourseListWithPeriod(parsed: UserStatusType | null): CourseListWithPeriod[] {
  if (!parsed || !parsed.userTakenCourseList) return [];

  const rows: ParsedCourseRow[] = parsed.userTakenCourseList.map((c: any) => ({
    year: Number(c.year) || 0,
    semester: normalizeSemester(c.semester),
    credit: Number(c.credit) || 0,
    grade: c.grade ?? null,
    courseCode: c.courseCode ?? c.code ?? '',
    courseName: c.courseName ?? c.course ?? '',
    courseType: c.courseType ?? c.type ?? '',
    creditRecognition: c.creditRecognition,
  }));

  const byKey: Record<string, ParsedCourseRow[]> = {};
  rows.forEach((c) => {
    const key = `${c.year}-${c.semester}`;
    if (!byKey[key]) byKey[key] = [];
    byKey[key].push(c);
  });

  const terms: CourseListWithPeriod[] = Object.entries(byKey).map(([key, list]) => {
    const [yStr, sem] = key.split('-');
    const year = Number(yStr) || 0;
    const avg = calcAverageGrade(list);

    return {
      year,
      semester_idx: semesterOrder(sem),
      semester_str: sem,
      grade: avg ?? 0,
      userTakenCourseList: list as any as CourseWithGradeStatusType[],
    };
  });

  terms.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return (a.semester_idx || 0) - (b.semester_idx || 0);
  });

  return terms;
}
