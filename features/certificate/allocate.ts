import { semesterOrder } from '@utils/course/semester';
import { matchesMinor, classifyCourse } from '@features/graduation/domain/classifier';
import { getHumanitiesAreas } from '@features/graduation/domain/constants';
import { courseCodeForRequirements, isApprovedRecognition } from '@features/graduation/domain/credit-recognition';
import { matchesDoubleMajor, resolveDoubleMajors } from '@features/graduation/domain/declared-programs';
import { resolveMajorCode } from '@features/graduation/domain/academic-context';
import { calculateRecognizedCredits } from '@features/graduation/domain/recognized-credits';
import { findMinorProgram } from '@features/graduation/domain/rule-catalog/academic-programs';
import { allocateScienceCourses, compareScienceCourseOrder } from '@features/graduation/domain/science-allocation';
import type { FineGrainedRequirement, ScienceField, TakenCourseType } from '@features/graduation/domain/types';
import { isEarnedCreditCourse } from '@utils/course/credits';
import type { CertificateAllocation, CertificateRowKey } from './rows';

const ENGLISH_II = new Set(['GS2652']);
const ENGLISH_I = new Set(['GS1601', 'GS1602', 'GS1603', 'GS1604', 'GS1607']);
const WRITING = /^GS15(1[1-3]|3[1-5])$/;
const FIELD_ROWS: Record<ScienceField, CertificateRowKey> = {
  math: 'math',
  physics: 'physics',
  chemistry: 'chemistry',
  biology: 'biology',
  sw: 'computing',
};

export interface AllocationContext {
  entryYear: number;
  userMajor?: string;
  userMinors?: readonly string[];
  doubleMajors?: readonly string[];
  advancedMajor?: boolean;
}

/**
 * 이수 과목을 확인서 줄에 나눠 적는다. 한 과목의 학점은 양식 안내대로 한 곳에만 적고,
 * 필수과목 판단은 졸업요건 엔진이 낸 결과(requirements)를 그대로 쓴다.
 */
export function allocateCertificate(
  takenCourses: readonly TakenCourseType[],
  context: AllocationContext,
  requirements: readonly FineGrainedRequirement[],
): CertificateAllocation[] {
  const { entryYear, advancedMajor } = context;
  const major = resolveMajorCode(context.userMajor).code;
  const minors = Array.from(
    new Set((context.userMinors ?? []).map((m) => findMinorProgram(m)?.canonicalCode).filter((m): m is string => !!m)),
  ).slice(0, 3);
  const doubles = resolveDoubleMajors(context.doubleMajors ? [...context.doubleMajors] : [], major).slice(0, 2);

  const pending = (c: TakenCourseType) => c.gradeStatus === 'in_progress';
  // 이수완료 과목을 필수 줄에 먼저 적고, 같은 상태끼리는 들은 순서대로 둔다.
  const courses = takenCourses
    .filter(isEarnedCreditCourse)
    .sort((a, b) => Number(pending(a)) - Number(pending(b)) || compareScienceCourseOrder(a, b));
  const left = new Map(courses.map((c) => [c, c.credit]));
  const result: CertificateAllocation[] = [];

  const put = (course: TakenCourseType, row: CertificateRowKey, max = Infinity, review?: string): number => {
    const amount = Math.min(left.get(course) ?? 0, max);
    if (amount <= 0) return 0;
    left.set(course, (left.get(course) ?? 0) - amount);
    result.push(entry(course, row, amount, review));
    return amount;
  };
  const entry = (
    c: TakenCourseType,
    row: CertificateRowKey,
    amount: number,
    review?: string,
  ): CertificateAllocation => {
    // 성적표를 다시 올려도 직접 옮긴 과목을 알아볼 수 있도록 순번이 아니라 과목과 학기로 만든다.
    const key = `${c.courseCode || c.courseName}-${c.year}-${c.semester}`;
    return {
      id: `${key}-${result.filter((r) => r.id.startsWith(`${key}-`)).length}`,
      courseCode: c.courseCode,
      courseName: c.courseName,
      year: c.year,
      semester: c.semester,
      amount,
      inProgress: pending(c),
      row,
      ...(review ? { review } : {}),
    };
  };
  const fill = (pool: readonly TakenCourseType[], row: CertificateRowKey, max: number) =>
    pool.reduce((room, course) => room - put(course, row, room), max);

  const codeOf = (c: TakenCourseType) => courseCodeForRequirements(c);
  const same =
    (c: Pick<TakenCourseType, 'courseCode' | 'year' | 'semester'>) =>
    (m: { courseCode: string; year: number; semester: string }) =>
      m.courseCode === c.courseCode && m.year === c.year && m.semester === c.semester;
  /** 엔진이 고른 필수과목. 택1처럼 필요한 수보다 많이 들었으면 필요한 만큼만 필수로 본다. */
  const required = (prefix: string) =>
    new Set(
      requirements
        .filter((req) => req.id.startsWith(prefix))
        .flatMap((req) =>
          courses.filter((c) => req.matchedCourses.some(same(c))).slice(0, req.requiredCredits || undefined),
        ),
    );

  // 1. 무학점 필수: 학점이 아니라 이수 학기 수를 적는다.
  (['arts', 'sports', 'colloquium'] as const).forEach((row) => {
    const req = requirements.find((r) => r.id === (row === 'colloquium' ? 'etc-colloquium' : row));
    courses
      .filter((c) => c.credit === 0 && req?.matchedCourses.some(same(c)))
      .forEach((c) => result.push(entry(c, row, 1)));
  });

  // 2. 졸업학점으로 인정되지 않는 학점을 먼저 뺀다.
  const requiredMajor = major ? required(`major-mandatory-rule-${major}-`) : new Set<TakenCourseType>();
  const category = new Map(courses.map((c) => [c, classifyCourse(c, major, undefined, entryYear)]));
  const isMinorHumanities = (c: TakenCourseType) =>
    minors.some((m) => m.startsWith('LH_') && matchesMinor(c.courseCode, m));
  calculateRecognizedCredits([...courses], entryYear, major, advancedMajor).excluded.forEach((excluded) => {
    // 전공 상한을 넘긴 학점은 전공선택의 마지막 과목부터 뺀다. 필수과목은 남긴다.
    const majorCap = excluded.reason.includes('전공 졸업 인정 상한');
    const candidates = majorCap
      ? [...courses].reverse().filter((c) => category.get(c) === 'major' && !requiredMajor.has(c))
      : courses.filter((c) => same(c)(excluded));
    let rest = excluded.credit;
    candidates.forEach((c) => {
      // 양식 안내: 인문사회 부전공은 자유선택 상한까지 넘긴 학점을 부전공 줄에 적는다.
      if (excluded.reason.includes('인문사회') && isMinorHumanities(c)) return;
      if (rest > 0) rest -= put(c, 'excluded', rest, excluded.reason);
    });
  });

  // 3. 기초·교양 필수
  const inCategory = (key: string) => courses.filter((c) => category.get(c) === key);
  const language = inCategory('languageBasic');
  fill(
    language.filter((c) => ENGLISH_I.has(codeOf(c))),
    'english',
    2,
  );
  fill(
    language.filter((c) => ENGLISH_II.has(codeOf(c))),
    'english',
    2,
  );
  fill(
    language.filter((c) => WRITING.test(codeOf(c))),
    'writing',
    3,
  );

  const humanities = inCategory('humanities');
  const areas = (c: TakenCourseType) => getHumanitiesAreas(codeOf(c));
  const only = (area: 'HUS' | 'PPE') => humanities.filter((c) => areas(c).includes(area) && areas(c).length === 1);
  const either = (area: 'HUS' | 'PPE') => humanities.filter((c) => areas(c).includes(area) && areas(c).length > 1);
  const husRoom = fill(only('HUS'), 'hus', 6);
  const ppeRoom = fill(only('PPE'), 'ppe', 6);
  fill(either('HUS'), 'hus', husRoom);
  fill(either('PPE'), 'ppe', ppeRoom);
  fill(humanities, 'humanities', 12);
  fill(humanities, 'humanitiesExtra', 12);

  const science = allocateScienceCourses(inCategory('scienceBasic'), entryYear);
  (['math', ...science.selectedFields] as ScienceField[]).forEach((field) =>
    science.fieldDetails.get(field)?.requiredCourses.forEach((c) => put(c, FIELD_ROWS[field])),
  );

  courses.forEach((c) => {
    const code = codeOf(c);
    if (code === 'GS1490') put(c, 'software', 2);
    else if (code === 'GS1901' || code === 'GS9301') put(c, 'freshman', 1);
    else if (code === 'GS1900') put(c, 'exploration', 1);
    else if (code === 'UC0901' || code === 'UC0902') put(c, 'economy', 1);
    else if (/910[23]$/.test(code)) put(c, 'thesis');
  });

  // 4. 본 전공, 복수전공, 부전공 순서로 한 번씩만 적는다.
  inCategory('major').forEach((c) => put(c, requiredMajor.has(c) ? 'majorRequired' : 'majorElective'));
  doubles.forEach((code, i) => {
    const mandatory = required(`double-major-mandatory-${code}-`);
    const n = (i + 1) as 1 | 2;
    courses
      .filter((c) => matchesDoubleMajor(c, code, entryYear))
      .forEach((c) => put(c, mandatory.has(c) ? `double${n}Required` : `double${n}Elective`));
  });
  minors.forEach((code, i) => {
    const mandatory = required(`minor-mandatory-rule-${code}-`);
    const n = (i + 1) as 1 | 2 | 3;
    courses
      .filter((c) => matchesMinor(codeOf(c), code))
      .forEach((c) => put(c, mandatory.has(c) ? `minor${n}Required` : `minor${n}Elective`));
  });

  // 5. 자유선택
  courses.forEach((c) => {
    const code = codeOf(c);
    const prefix = code.match(/^[A-Z]+/)?.[0] ?? '';
    const number = Number(code.match(/\d+/)?.[0] ?? 0);
    const kind = category.get(c);
    if (/^(UC|CC|UR)/.test(prefix)) put(c, 'common');
    else if (kind === 'languageBasic' || kind === 'etcMandatory') put(c, 'languageExtra');
    else if (kind === 'scienceBasic') put(c, 'scienceExtra');
    else if (prefix !== 'GS' && number >= 5000) put(c, 'graduate');
    else if (prefix && prefix !== 'GS') put(c, 'otherMajor');
    else if (/^GS[1-4][0-4]/.test(code)) put(c, 'scienceExtra');
    else
      put(
        c,
        'scienceExtra',
        Infinity,
        isApprovedRecognition(c) || kind === 'humanities'
          ? '이수구분을 확인해 주세요.'
          : '과목 코드만으로 영역을 알 수 없어요. 학점 인정 결과를 보고 옮겨 주세요.',
      );
  });

  return result.sort((a, b) => a.year - b.year || semesterOrder(a.semester) - semesterOrder(b.semester));
}
