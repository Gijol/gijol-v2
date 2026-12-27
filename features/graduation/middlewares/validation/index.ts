import { semesterOrder } from '@utils/course/semester';
import type { UserTakenCourseListType, TakenCourseType, CourseGradeStatus } from '../../domain/types';
import { RECOGNITION_AREAS } from '../../domain/credit-recognition';
import { isEarnedCreditCourse } from '@utils/course/credits';
import { HUMANITIES_CODE_PREFIXES } from '../../domain/constants';
import { COURSE_EQUIVALENCY_CATALOG } from '../../domain/rule-catalog/course-equivalencies';

export interface ValidationResult {
  ok: boolean;
  value?: UserTakenCourseListType;
  errors?: string[];
}

const COURSE_GRADE_STATUSES = new Set<CourseGradeStatus>(['official', 'in_progress', 'provisional']);

function normalizeCourseGradeStatus(rawStatus: unknown): CourseGradeStatus | undefined {
  if (typeof rawStatus !== 'string') return undefined;
  const status = rawStatus.trim().toLowerCase();
  return COURSE_GRADE_STATUSES.has(status as CourseGradeStatus) ? (status as CourseGradeStatus) : undefined;
}

/**
 * Parses raw input (e.g. from JSON or Excel) into a UserTakenCourseListType structure.
 * This function is defensive and ensures basic shape conformity.
 */
export const parseRawToTakenCourses = (raw: unknown): UserTakenCourseListType => {
  if (!raw || typeof raw !== 'object') {
    return { takenCourses: [] };
  }

  // If it's already in the shape { takenCourses: [...] }
  if ('takenCourses' in raw && Array.isArray((raw as any).takenCourses)) {
    return raw as UserTakenCourseListType;
  }

  // If it matches the fixture format { userTakenCourseList: [...] }
  if ('userTakenCourseList' in raw && Array.isArray((raw as any).userTakenCourseList)) {
    return { takenCourses: (raw as any).userTakenCourseList };
  }

  // If it's a direct array of courses
  if (Array.isArray(raw)) {
    return { takenCourses: raw };
  }

  // Fallback
  return { takenCourses: [] };
};

/**
 * Validates the semantic correctness of the taken courses list.
 * e.g. Year should be reasonable, semester should be non-empty string.
 */
export const validateTakenCourses = (input: UserTakenCourseListType): ValidationResult => {
  const errors: string[] = [];

  if (!input.takenCourses) {
    return { ok: false, errors: ['takenCourses array is missing'] };
  }

  input.takenCourses.forEach((course, index) => {
    if (course.creditRecognition) {
      const r = course.creditRecognition;
      if (r.matchedCourseCode !== undefined && typeof r.matchedCourseCode !== 'string')
        errors.push(`Row ${index}: Invalid matched course code`);
      if (r.institution !== undefined && typeof r.institution !== 'string')
        errors.push(`Row ${index}: Invalid institution`);
      if (
        !['approved', 'pending'].includes(r.status) ||
        (r.category && !RECOGNITION_AREAS.some((area) => area.value === r.category))
      )
        errors.push(`Row ${index}: Invalid credit recognition`);
    }
    if (!course.courseName) errors.push(`Row ${index}: Missing course name`);
    if (typeof course.credit !== 'number' || !Number.isFinite(course.credit) || course.credit < 0) {
      errors.push(`Row ${index}: Invalid credit value`);
    }
  });

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, value: input };
};

/**
 * 같은 과목을 다른 코드로 재수강한 경우(GS2544 → HS2544, GS2001 → MM2001)를 하나로 묶는 키.
 * 번호만 같은 다른 과목이 있으므로 과목명까지 같을 때만 묶는다.
 */
function retakeKey(course: TakenCourseType): string {
  const code = course.courseCode;
  const name = course.courseName.toLowerCase().replace(/[\s·:,()]/g, '');
  const prefix = code.match(/^[A-Z]+/)?.[0] ?? '';
  if (!name) return code;
  if (HUMANITIES_CODE_PREFIXES.has(prefix) && /^[A-Z]+\d{4}$/.test(code) && Number(code.slice(-4)) >= 2500)
    return `humanities:${code.slice(-4)}:${name}`;
  const relation = COURSE_EQUIVALENCY_CATALOG.find((item) => {
    if (item.relation === 'substitute') return false;
    const codes: readonly string[] =
      'courseCodes' in item ? item.courseCodes : [item.fromCourseCode, item.toCourseCode];
    return codes.includes(code);
  });
  return relation ? `${relation.id}:${name}` : code;
}

/**
 * Normalizes values (trim strings, standardize semester names).
 * Does strict type preservation (cannot add/remove fields).
 */
export const normalizeTakenCourses = (input: UserTakenCourseListType): UserTakenCourseListType => {
  // 1. First pass: normalize strings
  let normalizedCourses: TakenCourseType[] = input.takenCourses.map((c) => {
    const grade = c.grade?.trim().toUpperCase() || '';
    const explicitGradeStatus = normalizeCourseGradeStatus(c.gradeStatus);
    const gradeStatus = explicitGradeStatus ?? (grade ? 'official' : 'in_progress');
    const gradeStatusReason = c.gradeStatusReason?.trim();

    return {
      ...c,
      courseName: c.courseName?.trim() || '',
      courseCode:
        c.courseCode
          ?.trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '') || '',
      semester:
        (
          {
            봄: '1',
            spring: '1',
            '1학기': '1',
            가을: '2',
            fall: '2',
            '2학기': '2',
            여름: '여름학기',
            summer: '여름학기',
            겨울: '겨울학기',
            winter: '겨울학기',
          } as Record<string, string>
        )[c.semester?.trim()] ??
        c.semester?.trim() ??
        '',
      courseType: c.courseType?.trim() || '기타',
      grade,
      gradeStatus,
      ...(gradeStatusReason ? { gradeStatusReason } : {}),
    };
  });

  // 2. Failed attempts remain in the durable transcript but earn no graduation credit.
  // 2025 GIST academic handbook p. 12: F/U mandatory courses must be retaken
  // to acquire credit, and only S is the passing result of the S/U scheme.
  normalizedCourses = normalizedCourses.filter(isEarnedCreditCourse);

  // 3. Handle Retakes: Deduplicate by courseCode, keeping the one with better grade/info
  // Defines grade priority for sorting
  const gradeRank: Record<string, number> = {
    'A+': 100,
    A0: 95,
    'A-': 90,
    'B+': 85,
    B0: 80,
    'B-': 75,
    'C+': 70,
    C0: 65,
    'C-': 60,
    'D+': 55,
    D0: 50,
    S: 45, // S is usually passing, treat as reasonable
    U: 0,
    F: -1,
  };

  const getRank = (g: string) => gradeRank[g] || 0;

  // List of courses that can be taken multiple times (Colloquium, etc)
  // For now, only adding UC9331 as explicitly known repeatable requirement
  const REPEATABLE_CODES = new Set(['UC9331']);

  const validMap = new Map<string, TakenCourseType>();
  const repeatableCourses: TakenCourseType[] = [];

  normalizedCourses.forEach((course) => {
    const code = course.courseCode;
    if (!code) {
      repeatableCourses.push(course);
      return;
    } // Preserve uncoded recognition rows for review.

    if (REPEATABLE_CODES.has(code) || /^GS0[12]/.test(code) || /반도체\s*콜로퀴움/.test(course.courseName)) {
      repeatableCourses.push(course);
      return;
    }

    const key = retakeKey(course);
    if (validMap.has(key)) {
      const existing = validMap.get(key)!;
      const currentRank = getRank(course.grade || '');
      const existingRank = getRank(existing.grade || '');

      // Keep the one with higher rank
      if (currentRank > existingRank) {
        validMap.set(key, course);
      } else if (currentRank === existingRank) {
        // Tie-breaker: prefer recent year/semester
        if (course.year > existing.year) {
          validMap.set(key, course);
        } else if (course.year === existing.year && semesterOrder(course.semester) > semesterOrder(existing.semester)) {
          validMap.set(key, course);
        }
      }
    } else {
      validMap.set(key, course);
    }
  });

  return { takenCourses: [...Array.from(validMap.values()), ...repeatableCourses] };
};
