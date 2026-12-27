/** 졸업 이수요건 확인서(2026-07 배포 양식)의 줄 정의. 화면, 자동 배정, 엑셀 내보내기가 함께 쓴다. */

export type CertificateRowKey =
  | 'english'
  | 'writing'
  | 'hus'
  | 'ppe'
  | 'humanities'
  | 'software'
  | 'math'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'computing'
  | 'freshman'
  | 'exploration'
  | 'majorRequired'
  | 'majorElective'
  | 'minor1Required'
  | 'minor1Elective'
  | 'minor2Required'
  | 'minor2Elective'
  | 'minor3Required'
  | 'minor3Elective'
  | 'double1Required'
  | 'double1Elective'
  | 'double2Required'
  | 'double2Elective'
  | 'thesis'
  | 'economy'
  | 'common'
  | 'humanitiesExtra'
  | 'languageExtra'
  | 'scienceExtra'
  | 'otherMajor'
  | 'graduate'
  | 'arts'
  | 'sports'
  | 'colloquium'
  | 'excluded';

export type CertificateGroup = 'basic' | 'major' | 'program' | 'thesis' | 'free' | 'noCredit' | 'excluded';

export interface CertificateRow {
  key: CertificateRowKey;
  group: CertificateGroup;
  label: string;
  /** 양식에 적힌 기준. */
  standard: string;
  /** 2026 학사편람 인쇄 쪽수. */
  page: number;
  help?: string;
}

export const GROUP_TITLES: Record<CertificateGroup, string> = {
  basic: '기초·교양학점',
  major: '본 전공학점',
  program: '부전공·복수전공',
  thesis: '연구학점',
  free: '자유선택학점',
  noCredit: '무학점 필수',
  excluded: '확인서에 적지 않는 과목',
};

const row = (
  key: CertificateRowKey,
  group: CertificateGroup,
  label: string,
  standard: string,
  page: number,
  help?: string,
): CertificateRow => ({ key, group, label, standard, page, ...(help ? { help } : {}) });

export const CERTIFICATE_ROWS: readonly CertificateRow[] = [
  row('english', 'basic', '영어', '4학점', 18, '영어 I 1과목과 영어 II'),
  row('writing', 'basic', '글쓰기', '3학점', 18),
  row('hus', 'basic', '기초교양 (HUS)', '6학점', 19),
  row('ppe', 'basic', '기초교양 (PPE)', '6학점', 19),
  row('humanities', 'basic', '기초교양', '12학점', 19, 'HUS·PPE 6학점씩을 채우고 남은 인문사회 과목'),
  row('software', 'basic', '소프트웨어', '0~2학점', 19, '컴퓨터 프로그래밍을 이수했으면 0학점'),
  row('math', 'basic', '기초과학 (수학)', '6학점', 18),
  row('physics', 'basic', '기초과학 (물리)', '4학점', 18, '물리·화학·생명·전컴 중 3개 분야'),
  row('chemistry', 'basic', '기초과학 (화학)', '4학점', 18, '물리·화학·생명·전컴 중 3개 분야'),
  row('biology', 'basic', '기초과학 (생명)', '4학점', 18, '물리·화학·생명·전컴 중 3개 분야'),
  row('computing', 'basic', '기초과학 (전컴)', '3학점', 18, '물리·화학·생명·전컴 중 3개 분야'),
  row('freshman', 'basic', 'GIST 새내기', '1학점', 19, '2020학번까지는 신입생 세미나'),
  row('exploration', 'basic', 'GIST 전공탐색', '1학점', 19),
  row('majorRequired', 'major', '전공필수', '전공 합계 36~42학점', 21, '신소재공학은 30~42학점'),
  row('majorElective', 'major', '전공선택', '전공 합계 36~42학점', 21),
  row('minor1Required', 'program', '부전공(1) 전공필수', '학과 기준', 27),
  row('minor1Elective', 'program', '부전공(1) 전공선택', '학과 기준', 27),
  row('minor2Required', 'program', '부전공(2) 전공필수', '학과 기준', 27),
  row('minor2Elective', 'program', '부전공(2) 전공선택', '학과 기준', 27),
  row('minor3Required', 'program', '부전공(3) 전공필수', '학과 기준', 27),
  row('minor3Elective', 'program', '부전공(3) 전공선택', '학과 기준', 27),
  row('double1Required', 'program', '복수전공(1) 전공필수', '36~42학점', 30),
  row('double1Elective', 'program', '복수전공(1) 전공선택', '36~42학점', 30),
  row('double2Required', 'program', '복수전공(2) 전공필수', '36~42학점', 30),
  row('double2Elective', 'program', '복수전공(2) 전공선택', '36~42학점', 30),
  row('thesis', 'thesis', '학사논문연구', '6학점', 26, 'I과 II 각 3학점. II는 졸업예정학기에 수강'),
  row('economy', 'free', '과학기술과 경제', '1학점', 25),
  row('common', 'free', '그 밖의 대학 공통 과목', '0학점~', 33, '봉사와 창의함양은 각각 최대 1학점'),
  row('humanitiesExtra', 'free', '인문사회', '12학점 이내', 19, '24학점을 넘긴 인문사회 과목'),
  row(
    'languageExtra',
    'free',
    '언어선택·소프트웨어',
    '제한 없음',
    33,
    '필수를 넘긴 언어 과목과 그 밖의 소프트웨어 과목',
  ),
  row('scienceExtra', 'free', '기초과학선택', '제한 없음', 33, '필수를 넘긴 기초과학과 기초전공 과목'),
  row('otherMajor', 'free', '타전공', '제한 없음', 33, '부전공·복수전공으로 적은 과목은 제외'),
  row('graduate', 'free', '대학원 교과목', '제한 없음', 33),
  row('arts', 'noCredit', '예능실기', '2학기', 31, '2018~2019학번은 4학기'),
  row('sports', 'noCredit', '체육실기', '2학기', 31, '2018~2019학번은 4학기'),
  row('colloquium', 'noCredit', 'GIST대학 콜로퀴움', '2학기', 25),
  row('excluded', 'excluded', '졸업학점에서 제외', '적지 않음', 21, '인정 상한을 넘었거나 승인 전인 학점'),
];

const NO_CREDIT = new Set<CertificateRowKey>(['arts', 'sports', 'colloquium']);
export const isCreditRow = (key: CertificateRowKey) => !NO_CREDIT.has(key) && key !== 'excluded';
export const rowUnit = (key: CertificateRowKey) => (NO_CREDIT.has(key) ? '학기' : '학점');

/** 그 학번의 양식에 실제로 있는 줄만, 고른 프로그램 수에 맞춰 돌려준다. */
export function rowsFor(context: { entryYear: number; minors: number; doubleMajors: number }): CertificateRow[] {
  return CERTIFICATE_ROWS.filter(({ key }) => {
    if (key === 'exploration') return context.entryYear >= 2021;
    const program = /^(minor|double)(\d)/.exec(key);
    if (!program) return true;
    return Number(program[2]) <= (program[1] === 'minor' ? context.minors : context.doubleMajors);
  });
}

/** 과목 한 건(또는 상한에 걸려 나뉜 일부)이 들어갈 줄. */
export interface CertificateAllocation {
  id: string;
  courseCode: string;
  courseName: string;
  year: number;
  semester: string;
  /** 학점, 무학점 필수는 1학기. */
  amount: number;
  inProgress: boolean;
  row: CertificateRowKey;
  /** 자동으로 단정할 수 없어 학생이 확인해야 하는 이유. */
  review?: string;
}

export interface CreditSplit {
  completed: number;
  inProgress: number;
  total: number;
}

export function sumByRow(allocations: readonly CertificateAllocation[]): Record<CertificateRowKey, CreditSplit> {
  const sums = Object.fromEntries(
    CERTIFICATE_ROWS.map(({ key }) => [key, { completed: 0, inProgress: 0, total: 0 }]),
  ) as Record<CertificateRowKey, CreditSplit>;
  allocations.forEach(({ row: key, amount, inProgress }) => {
    sums[key][inProgress ? 'inProgress' : 'completed'] += amount;
    sums[key].total += amount;
  });
  return sums;
}

export function sumCredits(sums: Record<CertificateRowKey, CreditSplit>): CreditSplit {
  return CERTIFICATE_ROWS.filter(({ key }) => isCreditRow(key)).reduce(
    (acc, { key }) => ({
      completed: acc.completed + sums[key].completed,
      inProgress: acc.inProgress + sums[key].inProgress,
      total: acc.total + sums[key].total,
    }),
    { completed: 0, inProgress: 0, total: 0 },
  );
}

export interface CertificateIssue {
  row?: CertificateRowKey;
  message: string;
}

/** 제출 전에 비어 있거나 상한을 넘긴 줄을 알려준다. 판정 자체는 졸업요건 엔진이 한다. */
export function findIssues(
  sums: Record<CertificateRowKey, CreditSplit>,
  context: { entryYear: number; major?: string; advancedMajor?: boolean },
): CertificateIssue[] {
  const issues: CertificateIssue[] = [];
  const need = (key: CertificateRowKey, min: number) => {
    const short = min - sums[key].total;
    const { label } = CERTIFICATE_ROWS.find((item) => item.key === key)!;
    if (short > 0)
      issues.push({
        row: key,
        message: `${label} ${short}${rowUnit(key)}${rowUnit(key) === '학점' ? '이' : '가'} 부족해요.`,
      });
  };
  need('english', 4);
  need('writing', 3);
  need('hus', 6);
  need('ppe', 6);
  need('humanities', 12);
  if (sums.computing.total === 0) need('software', 2);
  need('math', 6);
  const fields = [
    sums.physics.total >= 4,
    sums.chemistry.total >= 4,
    sums.biology.total >= 4,
    sums.computing.total >= 3,
  ];
  if (fields.filter(Boolean).length < 3)
    issues.push({ row: 'physics', message: '물리·화학·생명·전컴 중 3개 분야를 채워야 해요.' });
  need('freshman', 1);
  if (context.entryYear >= 2021) need('exploration', 1);

  const major = sums.majorRequired.total + sums.majorElective.total;
  const majorMin = context.advancedMajor ? 54 : context.major === 'MA' ? 30 : 36;
  if (major < majorMin) issues.push({ row: 'majorElective', message: `전공 ${majorMin - major}학점이 부족해요.` });
  if (major > 42 && !context.advancedMajor)
    issues.push({ row: 'majorElective', message: '전공은 42학점까지만 인정돼요. 넘는 과목은 제외로 옮겨 주세요.' });
  need('thesis', 6);
  need('economy', 1);
  if (sums.humanitiesExtra.total > 12)
    issues.push({ row: 'humanitiesExtra', message: '자유선택 인문사회는 12학점까지만 적을 수 있어요.' });
  const terms = context.entryYear >= 2020 ? 2 : 4;
  need('arts', terms);
  need('sports', terms);
  need('colloquium', 2);
  const { total } = sumCredits(sums);
  if (total < 130) issues.push({ message: `총 이수학점이 ${130 - total}학점 부족해요.` });
  return issues;
}
