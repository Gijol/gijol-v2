/**
 * Course Classifier - Embedded from legacy grad-classifier.ts
 * Classifies courses into graduation categories
 */

import type { TakenCourseType, CategoryKey } from './types';
import {
  LANGUAGE_BASIC_CODES,
  LANGUAGE_KEYWORDS,
  SCIENCE_BASIC_CODES,
  SCIENCE_KEYWORDS,
  ETC_MANDATORY_CODES,
  THESIS_SUFFIXES,
  HUMANITY_KEYWORDS,
  ZERO_CREDIT_PE_PREFIX,
  COMMON_MAJOR_PREFIXES,
  HUMANITIES_CODE_PREFIXES,
  getHumanitiesAreas,
} from './constants';
import { MANUAL_PROGRAM_COURSES } from './rule-catalog/manual-program-courses';
import { isApprovedRecognition } from './credit-recognition';
import { isBasicScienceCode, SOFTWARE_BASIC_CODES } from './rule-catalog/science-courses';
import { getAliases } from './constants/alias-mappings';
import { resolveMajorCode } from './academic-context';
import { findMinorProgram, getCourseCodesForProgram, getMajorProgramByCode } from './rule-catalog/academic-programs';

// ===== Helper Functions =====

function normalizeCode(code?: string): string {
  if (!code) return '';
  return String(code)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function normalizeName(name?: string): string {
  return (name || '').toString().toLowerCase();
}

const HUMANITIES_TRANSCRIPT_PREFIXES = new Set(['HS', 'EB', 'LH', 'MB', 'PP', 'SS']);

function isHumanitiesTranscriptCode(code: string): boolean {
  const prefix = code.match(/^[A-Z]+/)?.[0] || '';
  return HUMANITIES_CODE_PREFIXES.has(prefix);
}

function isRecognizedHumanitiesCourseCode(code: string): boolean {
  const prefix = code.match(/^[A-Z]+/)?.[0] || '';
  return HUMANITIES_TRANSCRIPT_PREFIXES.has(prefix) || getHumanitiesAreas(code).length > 0;
}

// Constants moved to ./constants/classifier-constants.ts

// ===== Main Classifier =====

export function matchesMinor(courseCode: string, minorInput: string): boolean {
  const code = normalizeCode(courseCode);
  const minorProgram = findMinorProgram(minorInput);

  if (!minorProgram) {
    return false;
  }

  const handbookCodes = MANUAL_PROGRAM_COURSES[minorProgram.canonicalCode];
  if (minorProgram.canonicalCode.startsWith('LH_') && handbookCodes && isHumanitiesTranscriptCode(code)) {
    return handbookCodes.some((candidate) => candidate.slice(-4) === code.slice(-4));
  }

  // Get all equivalent codes (including aliases) for cross-listed course matching.
  const aliases = getAliases(code);
  const allCodes = [code, ...aliases];
  const programCourseCodes = getCourseCodesForProgram(minorProgram);

  if (allCodes.some((candidate) => programCourseCodes.includes(candidate))) {
    return true;
  }

  // Unknown codes need handbook evidence; a department prefix alone is not approval.

  return false;
}

export function classifyCourse(
  course: TakenCourseType,
  userMajor?: string,
  userMinors?: string[],
  entryYear = 2021,
): CategoryKey {
  const code = normalizeCode(course.courseCode);
  const name = normalizeName(course.courseName);
  const alphaMatch = code.match(/^[A-Z]+/);
  const prefix = alphaMatch ? alphaMatch[0] : '';
  const credit = Number(course.credit) || 0;
  // 과목명 추정은 코드가 없거나 영역이 섞여 있는 GS 코드에만 쓴다. (예: FE4303 '전력경제'는 인문사회가 아님)
  const titleDecides = !code || prefix === 'GS';

  if (course.creditRecognition?.status === 'pending') return 'otherUncheckedClass';
  if (isApprovedRecognition(course) && course.creditRecognition?.category) return course.creditRecognition.category;

  // Manual p.22: humanities mother courses keep their category. A declared
  // humanities minor also evaluates them, without adding credits twice.
  if (isRecognizedHumanitiesCourseCode(code)) return 'humanities';

  // 1) 부전공/복수전공 우선 (타 전공도 부전공으로 이수 가능)
  if (userMinors?.some((m) => matchesMinor(course.courseCode, m))) {
    return 'minor';
  }

  if ((SOFTWARE_BASIC_CODES as readonly string[]).includes(code)) return 'etcMandatory';
  // Explicit academic classifications take precedence over words such as English or physics.
  if (isRecognizedHumanitiesCourseCode(code)) return 'humanities';
  if (isBasicScienceCode(code, entryYear)) return 'scienceBasic';

  // 2) 기타 필수 (논문연구/새내기/전공탐색/경제/창의함양/콜로퀴움)
  if (ETC_MANDATORY_CODES.has(code)) return 'etcMandatory';
  if (THESIS_SUFFIXES.some((suf) => code.endsWith(suf))) return 'etcMandatory';
  // 전공 콜로퀴움(MM4901, AI2002)은 전공 학점이므로 GIST대학·반도체 콜로퀴움만 공통 필수로 본다.
  if (/(논문연구|새내기|전공탐색|과학기술과 경제|gist\s*대학\s*콜로퀴움|반도체\s*콜로퀴움|창의함양|봉사)/.test(name)) {
    return 'etcMandatory';
  }
  if (/^UC|^CC|^UR/.test(prefix)) return 'etcMandatory';

  // 3) 언어의 기초
  if (LANGUAGE_BASIC_CODES.has(code)) return 'languageBasic';
  if (titleDecides && LANGUAGE_KEYWORDS.some((kw) => name.includes(kw))) return 'languageBasic';

  // 4) 전공
  const resolvedMajor = resolveMajorCode(userMajor);
  if (resolvedMajor.code) {
    const majorProgram = getMajorProgramByCode(resolvedMajor.code);

    // Check exact mapping from course_code_sets
    if (majorProgram) {
      const set = getCourseCodesForProgram(majorProgram);
      if (set.includes(code)) return 'major';
    }

    // Fallback: Prefix matching
    const majorPrefixes = majorProgram?.coursePrefixes ?? [resolvedMajor.code];
    // 편람 p.33: 대학원 교과목(5000번대 이상)은 전공이 아니라 자유선택이다.
    const isGraduateCourse = Number(code.match(/\d+/)?.[0] ?? 0) >= 5000;
    if (!isGraduateCourse && majorPrefixes.some((majorPrefix) => prefix.startsWith(majorPrefix))) return 'major';
  }

  // MOOC 지정은 수업 방식일 뿐이므로 인문사회·전공 판정 뒤에 본다.
  if (name.includes('mooc')) return 'otherUncheckedClass';

  // 5) 기초과학
  if (SCIENCE_BASIC_CODES.has(code)) return 'scienceBasic';
  // Removed strict prefix check for BS|CH|PH|MA|MM|MT because user requested that
  // if it's not the user's major/minor, it should be Free Elective, not Science Basic.
  // Exception: Generic 'GS' Science courses should likely be in SCIENCE_BASIC_CODES anyway.

  if (titleDecides && SCIENCE_KEYWORDS.some((kw) => name.includes(kw))) return 'scienceBasic';

  // 6) 인문사회
  if (titleDecides && HUMANITY_KEYWORDS.some((kw) => name.includes(kw))) {
    return 'humanities';
  }

  // 7) 0학점 체육/예체능
  if (credit === 0 && ZERO_CREDIT_PE_PREFIX.some((p) => code.startsWith(p))) {
    return 'otherUncheckedClass';
  }

  // 8) 나머지
  return 'otherUncheckedClass';
}
export { COMMON_MAJOR_PREFIXES };
