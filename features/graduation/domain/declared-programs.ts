import { classifyCourse } from './classifier';
import { courseCodeForRequirements } from './credit-recognition';
import {
  findMajorProgram,
  getCourseCodesForProgram,
  getMajorProgramByCode,
  getMinorProgramByCode,
} from './rule-catalog/academic-programs';
import {
  getMajorCreditRequirement,
  getMajorMandatoryRulesForContext,
  getMinorMandatoryRulesForContext,
} from './rule-catalog/major-minor-requirements';
import { compareAcademicTerms } from './rule-catalog/schema';
import type {
  AcademicTerm,
  FineGrainedRequirement,
  MatchedCourseInfo,
  MinorDeclarationTerms,
  RequirementSource,
  TakenCourseType,
} from './types';

/** 선언 학기 저장 키. 부전공은 코드 그대로, 복수전공은 접두어를 붙여 같은 코드와 섞이지 않게 한다. */
export const doubleMajorTermKey = (code: string) => `DM_${code}`;

export const DOUBLE_MAJOR_EXCLUDED = new Set(['SE', 'FE']);
export const ADVANCED_MAJOR_CREDITS = 54;
const DUAL_COUNT_LIMIT = 9;

const PATH_2026 = 'docs/bachelor_manual/2026_manual.pdf';
const DOUBLE_SOURCES: readonly RequirementSource[] = [
  { manualYear: 2026, page: 30, path: PATH_2026, note: '복수전공: 필수과목 포함 학번별 전공 최소학점' },
  { manualYear: 2026, page: 16, path: PATH_2026, note: '복수전공: 성적부가 방식, 이중 인정 최대 9학점, 논문 면제' },
];
const ADVANCED_SOURCES: readonly RequirementSource[] = [
  { manualYear: 2026, page: 30, path: PATH_2026, note: '심화전공: 전공필수 포함 54학점 이상' },
];

/** 편람 연도별 부전공 이수요건 표. page는 PDF 쪽, note에 인쇄 쪽을 함께 적는다. */
const MINOR_TABLE_PAGES: Record<number, { pdf: number; printed: string }> = {
  2020: { pdf: 15, printed: '28' },
  2021: { pdf: 27, printed: '26~27' },
  2022: { pdf: 14, printed: '26~27' },
  2023: { pdf: 15, printed: '28~30' },
  2024: { pdf: 24, printed: '23~25' },
  2025: { pdf: 27, printed: '26~28' },
};

export function declaredMinorSource(term?: AcademicTerm): RequirementSource | undefined {
  const table = term && MINOR_TABLE_PAGES[term.year];
  if (!term || !table) return undefined;
  return {
    manualYear: term.year,
    page: table.pdf,
    path: `docs/bachelor_manual/${term.year}_manual.pdf`,
    note: `선언 시점 ${term.year} 학사편람 부전공 이수요건 (인쇄 ${table.printed}쪽)`,
  };
}

const isRegular = (semester: string) => semester === '1' || semester === '2';

function regularTermsAfter(courses: readonly TakenCourseType[], term: AcademicTerm): number {
  return new Set(
    courses
      .filter((c) => c.year > 0 && isRegular(c.semester) && compareAcademicTerms(c, term) > 0)
      .map((c) => `${c.year}-${c.semester}`),
  ).size;
}

const info = (c: TakenCourseType): MatchedCourseInfo => ({
  courseCode: c.courseCode,
  courseName: c.courseName,
  credit: c.credit,
  year: c.year,
  semester: c.semester,
});

/** 선언 후 정규학기 수학 조건. 부족하면 앞으로 채울 수 있으므로 미충족이 아니라 확인 항목으로 둔다. */
export function termsAfterDeclaration(
  id: string,
  courses: readonly TakenCourseType[],
  term: AcademicTerm | undefined,
  required: number,
  name: string,
  sourceRefs: readonly RequirementSource[],
): FineGrainedRequirement[] {
  if (!term) return [];
  const count = regularTermsAfter(courses, term);
  return [
    {
      id,
      categoryKey: 'minor',
      label: `${name} 선언 후 정규 ${required}학기 이상 수학`,
      requiredCredits: required,
      acquiredCredits: Math.min(count, required),
      missingCredits: Math.max(0, required - count),
      unit: 'semesters',
      satisfied: count >= required,
      importance: 'should',
      hint:
        count >= required
          ? `${term.year}-${term.semester}학기 선언 이후 정규학기 ${count}개를 이수했습니다.`
          : `${term.year}-${term.semester}학기 선언 이후 정규 ${required - count}학기를 더 다녀야 합니다.`,
      sourceRefs,
      matchedCourses: [],
    },
  ];
}

/** 선언 연도에 따라 필수과목 규칙이 다른 부전공. 결과가 갈릴 때만 선언 학기를 묻는다. */
const TERM_SENSITIVE_MINORS = new Set(['PS', 'CT']);

export function minorOutcomeDependsOnTerm(
  minorCode: string,
  entryYear: number,
  isSatisfied: (rules: ReturnType<typeof getMinorMandatoryRulesForContext>) => boolean,
): boolean {
  if (!TERM_SENSITIVE_MINORS.has(minorCode)) return false;
  const outcomes = [2021, 2022, 2023, 2025, 2026]
    .filter((year) => year > entryYear)
    .map((year) =>
      isSatisfied(getMinorMandatoryRulesForContext(minorCode, { entryYear, declarationTerm: { year, semester: '1' } })),
    );
  return new Set(outcomes).size > 1;
}

export function resolveDoubleMajors(inputs: readonly string[] | undefined, userMajor?: string): string[] {
  return Array.from(
    new Set((inputs ?? []).map((input) => findMajorProgram(input)?.canonicalCode).filter((c): c is string => !!c)),
  ).filter((code) => code !== userMajor);
}

export function matchesDoubleMajor(course: TakenCourseType, code: string, entryYear: number): boolean {
  const program = getMajorProgramByCode(code);
  if (!program) return false;
  return (
    getCourseCodesForProgram(program).includes(courseCodeForRequirements(course)) ||
    classifyCourse(course, code, undefined, entryYear) === 'major'
  );
}

export interface DeclaredProgramInput {
  allCourses: TakenCourseType[];
  majorCourses: TakenCourseType[];
  entryYear: number;
  userMajor?: string;
  doubleMajors: readonly string[];
  advancedMajor?: boolean;
  declarationTerms?: MinorDeclarationTerms;
}

export function buildDeclaredProgramRequirements(input: DeclaredProgramInput): FineGrainedRequirement[] {
  const { allCourses, majorCourses, entryYear, userMajor, declarationTerms } = input;
  const reqs: FineGrainedRequirement[] = [];

  input.doubleMajors.forEach((code) => {
    const start = reqs.length;
    const label = getMajorProgramByCode(code)?.label ?? code;
    const term = declarationTerms?.[doubleMajorTermKey(code)];
    const eligible = allCourses.filter((c) => matchesDoubleMajor(c, code, entryYear) && !/910[23]$/.test(c.courseCode));
    // 성적이 아직 없는 과목은 수강 중으로 보고, S/U로 확정된 과목만 제외한다.
    const letter = eligible.filter((c) => c.grade.trim().toUpperCase() !== 'S');
    const sPass = eligible.filter((c) => !letter.includes(c));

    let shared = 0;
    const accepted: TakenCourseType[] = [];
    const overShared: TakenCourseType[] = [];
    letter.forEach((c) => {
      if (majorCourses.includes(c)) {
        if (shared + c.credit > DUAL_COUNT_LIMIT) return overShared.push(c);
        shared += c.credit;
      }
      return accepted.push(c);
    });

    const required = getMajorCreditRequirement(entryYear, code).requiredCredits;
    const credits = accepted.reduce((sum, c) => sum + c.credit, 0);
    if (DOUBLE_MAJOR_EXCLUDED.has(code))
      reqs.push({
        id: `double-major-unavailable-${code}`,
        categoryKey: 'minor',
        label: `${label}는 복수전공 대상이 아님`,
        requiredCredits: 0,
        acquiredCredits: 0,
        missingCredits: 0,
        satisfied: false,
        status: 'needs_review',
        importance: 'must',
        hint: '2026 학사편람 p.16의 복수전공 대상 학과가 아닙니다. 별도 승인 내역을 확인해 주세요.',
        sourceRefs: DOUBLE_SOURCES,
        matchedCourses: [],
      });
    reqs.push({
      id: `double-major-credits-${code}`,
      categoryKey: 'minor',
      label: `${label} 복수전공 학점 (${credits}/${required}학점)`,
      requiredCredits: required,
      acquiredCredits: credits,
      missingCredits: Math.max(0, required - credits),
      satisfied: credits >= required,
      importance: 'must',
      hint: `주전공과 겹치는 과목은 최대 ${DUAL_COUNT_LIMIT}학점까지 이중으로 인정됩니다. 현재 ${shared}학점이 겹칩니다.`,
      sourceRefs: DOUBLE_SOURCES,
      matchedCourses: accepted.map(info),
      excludedCourses: [
        ...sPass.map((c) => ({ ...info(c), reason: '복수전공은 성적부가 방식(A+~D0) 과목만 인정합니다.' })),
        ...overShared.map((c) => ({ ...info(c), reason: '주전공과의 이중 인정 한도 9학점을 넘었습니다.' })),
      ],
    });
    getMajorMandatoryRulesForContext(code, { entryYear }).forEach((rule, index) => {
      const matched = allCourses.filter((c) => rule.courses.includes(courseCodeForRequirements(c)));
      const count = Math.min(matched.length, rule.requiredCount);
      reqs.push({
        id: `double-major-mandatory-${code}-${index}`,
        categoryKey: 'minor',
        label: rule.label,
        requiredCredits: rule.requiredCount,
        acquiredCredits: count,
        missingCredits: rule.requiredCount - count,
        unit: 'courses',
        satisfied: count >= rule.requiredCount,
        importance: 'must',
        sourceRefs: [...rule.sourceRefs, ...DOUBLE_SOURCES.slice(0, 1)],
        matchedCourses: matched.map(info),
        relatedCoursePatterns: { codePrefixes: [...rule.courses] },
      });
    });
    reqs.push(
      ...termsAfterDeclaration(`double-major-terms-${code}`, allCourses, term, 2, `${label} 복수전공`, DOUBLE_SOURCES),
    );
    reqs.slice(start).forEach((r) => (r.program = { code, kind: 'doubleMajor', label: `${label} 복수전공` }));
  });

  if (input.advancedMajor && userMajor) {
    const credits = majorCourses.reduce((sum, c) => sum + c.credit, 0);
    reqs.push({
      id: 'advanced-major-credits',
      categoryKey: 'major',
      label: `심화전공 전공학점 (${credits}/${ADVANCED_MAJOR_CREDITS}학점)`,
      requiredCredits: ADVANCED_MAJOR_CREDITS,
      acquiredCredits: credits,
      missingCredits: Math.max(0, ADVANCED_MAJOR_CREDITS - credits),
      satisfied: credits >= ADVANCED_MAJOR_CREDITS,
      importance: 'must',
      hint: '심화전공 선언자는 42학점을 넘는 전공 학점도 졸업 학점으로 인정됩니다.',
      sourceRefs: ADVANCED_SOURCES,
      matchedCourses: majorCourses.map(info),
    });
    if (userMajor === 'PS')
      [
        ['PS2202', '고전역학 및 연습 II'],
        ['PS3206', '수리물리 II'],
        ['PS4204', '물리실험 II'],
      ].forEach(([code, name]) => {
        const matched = allCourses.filter((c) => courseCodeForRequirements(c) === code);
        reqs.push({
          id: `advanced-major-${code.toLowerCase()}`,
          categoryKey: 'major',
          label: `심화전공 필수 ${name} (${code})`,
          requiredCredits: 1,
          acquiredCredits: matched.length ? 1 : 0,
          missingCredits: matched.length ? 0 : 1,
          unit: 'courses',
          satisfied: matched.length > 0,
          importance: 'must',
          sourceRefs: ADVANCED_SOURCES,
          matchedCourses: matched.map(info),
          relatedCoursePatterns: { codePrefixes: [code] },
        });
      });
  }
  return reqs;
}

export function minorLabel(code: string): string {
  return getMinorProgramByCode(code)?.label.replace(/\s*\(.*\)$/, '') ?? code;
}
