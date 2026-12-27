/**
 * Independent oracle: each expectation is read from the 2026 bachelor handbook (pp.18-34),
 * never from the engine's own rule catalog. One valid student is changed one clause at a time.
 */
import { uploadAndEvaluate } from '@/features/graduation/usecases/uploadAndEvaluate';

type Row = [code: string, name: string, credit: number, term: string, grade?: string];
const t = (term: string) => ({ year: Number(term.split('-')[0]), semester: term.split('-')[1] });

const base = (y: number): Row[] => [
  ['GS1601', '영어 I', 2, `${y}-1`],
  ['GS2652', '영어 II', 2, `${y}-2`],
  ['GS1513', '글쓰기의 기초: 창의적 글쓰기', 3, `${y}-1`],
  ['GS2544', '문화콘텐츠의 이해', 3, `${y}-2`],
  ['GS2614', '초기 근대의 서양', 3, `${y + 1}-1`],
  ['GS2731', '미시경제학', 3, `${y + 1}-1`],
  ['GS3786', '정치경제론', 3, `${y + 1}-2`],
  ['GS2734', '행복의 조건', 3, `${y + 1}-2`],
  ['GS2707', '오타쿠 대중문화론', 3, `${y + 2}-1`],
  ['GS2743', '인간의 마음과 행동 2', 3, `${y + 2}-1`],
  ['HS2503', '한국현대소설의 이해', 3, `${y + 2}-2`],
  ['GS1001', '미적분학과 응용', 3, `${y}-1`],
  ['GS2001', '다변수해석학과 응용', 3, `${y}-2`],
  ['GS1401', '컴퓨터 프로그래밍', 3, `${y}-1`],
  ['GS1101', '일반물리학 및 연습 I', 3, `${y}-1`],
  ['GS1111', '일반물리학 실험 I', 1, `${y}-1`],
  ['GS1301', '생물학', 3, `${y}-2`],
  ['GS1311', '일반생물학 실험', 1, `${y}-2`],
  ['GS1901', 'GIST 새내기', 1, `${y}-1`],
  ['EC3102', '컴퓨터 시스템 이론 및 실험', 4, `${y + 1}-1`],
  ...['EC2202', 'EC2206', 'EC3204', 'EC4206', 'EC3216', 'EC4219', 'EC4212', 'EC4204', 'EC4205', 'EC4215', 'EC4202'].map(
    (c, i): Row => [c, `전공 ${i}`, 3, `${y + 1 + (i % 3)}-2`],
  ),
  ['EC9102', '학사논문연구 I', 3, `${y + 3}-1`],
  ['EC9103', '학사논문연구 II', 3, `${y + 3}-2`],
  ['UC0901', '과학기술과 경제', 1, `${y + 1}-1`],
  ['UC0202', '창의함양', 1, `${y + 1}-1`],
  ['UC9331', 'GIST대학 콜로퀴움', 0, `${y}-1`, 'S'],
  ['UC9331', 'GIST대학 콜로퀴움', 0, `${y}-2`, 'S'],
  ['GS0104', '배드민턴', 0, `${y}-1`, 'S'],
  ['GS0102', '테니스', 0, `${y}-2`, 'S'],
  ['GS0211', '드로잉', 0, `${y}-1`, 'S'],
  ['GS0213', '컴퓨터 음악 만들기', 0, `${y}-2`, 'S'],
  ['GS2002', '미분방정식과 응용', 3, `${y + 2}-1`],
  ['GS2004', '선형대수학과 응용', 3, `${y + 2}-1`],
  ['GS1201', '일반화학 및 연습 I', 3, `${y + 2}-1`],
  ['GS2408', '객체 지향 프로그래밍', 3, `${y + 2}-1`],
  ['GS2475', '환경오염', 3, `${y + 2}-1`],
  ['BS2204', '해부조직학', 3, `${y + 2}-1`],
  ['MD2101', '의공학 개론', 3, `${y + 2}-1`],
  ['CT4202', '아트앤테크놀로지', 3, `${y + 2}-2`],
  ['CT4203', '인간-컴퓨터 상호작용', 3, `${y + 2}-2`],
  ['CT4305', '피지컬 컴퓨팅 스튜디오', 3, `${y + 2}-2`],
  ['GS1451', '소재와 미래과학기술', 3, `${y + 2}-2`],
  ['GS1432', '기계로봇공학개론', 3, `${y + 2}-2`],
];

const run = async (rows: Row[], entryYear = 2020, userMajor = 'EC', extra = {}) => {
  const out = await uploadAndEvaluate(
    {
      takenCourses: rows.map(([courseCode, courseName, credit, term, grade = 'A0']) => ({
        ...t(term),
        courseCode,
        courseName,
        credit,
        grade,
        courseType: '',
      })),
    },
    { entryYear, userMajor, ...extra },
  );
  return out.data!;
};
const without = (rows: Row[], ...codes: string[]) => rows.filter(([c]) => !codes.includes(c));
const free = (n: number): Row[] =>
  Array.from({ length: n }, (_, i): Row => [`CH42${10 + i}`, `타전공 ${i}`, 3, '2022-2']);
const req = (d: Awaited<ReturnType<typeof run>>, id: string) => d.fineGrainedRequirements!.find((r) => r.id === id)!;

describe('2026 handbook oracle: one clause at a time', () => {
  const b = base(2020);

  test('p.34 a student meeting every clause graduates with exactly 130 credits', async () => {
    const d = await run(b);
    expect(d.totalCredits).toBe(130);
    expect(d.overallStatus).toBe('satisfied');
  });

  const failing: [string, Row[], number?][] = [
    ['p.34 129 credits', [...without(b, 'UC0202')]],
    ['p.34 major 34 < 36', [...without(b, 'EC4202'), ...free(1)]],
    ['p.34 no major-mandatory lab course', [...without(b, 'EC3102'), ['EC4213', '전공', 4, '2022-2']]],
    ['p.34 thesis I only', [...without(b, 'EC9103'), ...free(1)]],
    ['p.34 failed thesis II', [...without(b, 'EC9103'), ['EC9103', '학사논문연구 II', 3, '2023-2', 'U'], ...free(1)]],
    ['p.19 HUS 3 of 6', [...without(b, 'GS2614', 'HS2503'), ['GS2701', '한국사회의 이해', 3, '2022-1'], ...free(1)]],
    ['p.19 humanities 21 of 24', [...without(b, 'HS2503'), ...free(1)]],
    ['p.18 no calculus', [...without(b, 'GS1001'), ...free(1)]],
    ['p.18 science lecture without its lab', [...without(b, 'GS1111'), ...free(1)]],
    ['p.18 lab taken before the lecture', b.map((r): Row => (r[0] === 'GS1311' ? [r[0], r[1], r[2], '2019-2'] : r))],
    ['p.18 writing missing', [...without(b, 'GS1513'), ...free(1)]],
    ['p.34 one colloquium term', b.filter((r) => !(r[0] === 'UC9331' && r[3] === '2020-2'))],
    ['p.31 one sports term', without(b, 'GS0102')],
    ['p.31 failed arts class', b.map((r): Row => (r[0] === 'GS0213' ? [r[0], r[1], 0, r[3], 'U'] : r))],
    ['p.34 과학기술과 경제 missing', [...without(b, 'UC0901'), ...free(1)]],
    ['p.34 새내기 missing', [...without(b, 'GS1901'), ...free(1)]],
    ['p.34 2019 entrants need four arts and sports terms', base(2019), 2019],
    ['p.33 2021 entrants need 전공탐색', base(2021), 2021],
  ];
  test.each(failing)('%s is not a pass', async (_n, rows, year = 2020) => {
    expect((await run(rows, year)).overallStatus).toBe('unsatisfied');
  });

  test('p.33 2021 entrant with 전공탐색 passes', async () => {
    const d = await run([...base(2021), ['GS1900', 'GIST 전공탐색', 1, '2021-2']], 2021);
    expect(d.overallStatus).toBe('satisfied');
  });

  test('p.34 only 42 major credits count toward 130', async () => {
    const extra = ['EC4213', 'EC4214', 'EC4216'].map((c): Row => [c, '전공', 3, '2023-1']);
    const d = await run([...without(b, 'GS1451', 'GS1432', 'CT4305'), ...extra]);
    expect(d.totalCredits).toBe(126);
    expect(d.overallStatus).not.toBe('satisfied');
  });

  test('p.19 only 36 humanities credits count toward 130', async () => {
    const extra = ['HS2505', 'HS2506', 'HS2507', 'HS2509', 'HS2510'].map((c): Row => [c, '문학', 3, '2023-1']);
    const d = await run([...b, ...extra]);
    expect(d.totalCredits).toBe(142);
  });

  test('p.33 service courses count once in total', async () => {
    const d = await run([...b, ['UC0201', '사회봉사', 1, '2022-1'], ['UC0203', '해외봉사', 1, '2022-2']]);
    expect(d.totalCredits).toBe(131);
  });

  test('p.18 programming can be replaced by software basics and all three sciences', async () => {
    const rows: Row[] = [
      ...without(b, 'GS1401', 'GS1451'),
      ['GS1490', 'SW기초와 코딩', 2, '2020-1'],
      ['GS1211', '일반화학실험 I', 1, '2022-2'],
      ...free(1),
    ];
    expect((await run(rows)).overallStatus).toBe('satisfied');
    expect((await run([...without(rows, 'GS1490'), ...free(2)])).overallStatus).toBe('unsatisfied');
  });

  test('p.22 HUS and PPE need a humanities course, not a matching number', async () => {
    // MM2701 확률과 통계 shares its last four digits with HS2701 한국사회의 이해.
    const rows: Row[] = [
      ...without(b, 'GS2731', 'GS3786', 'GS2734', 'GS2743', 'GS2707'),
      ['MM2701', '확률과 통계', 3, '2022-1'],
      ['MM3604', '수치해석', 3, '2022-1'],
      ['AI2601', 'AI로봇개론', 3, '2022-1'],
      ['AI3601', '핸즈온 AI로봇제작', 3, '2022-1'],
      ['AI3501', '컴퓨터 그래픽스', 3, '2022-1'],
    ];
    const d = await run(rows);
    expect(d.graduationCategory.humanities.totalCredits).toBe(9);
    expect(req(d, 'humanities-ppe').acquiredCredits).toBe(0);
    expect(d.overallStatus).toBe('unsatisfied');
  });

  test('a course whose title merely mentions 사회/문화/행동 is not humanities', async () => {
    const rows: Row[] = [
      ...without(b, 'HS2503'),
      ['FE4303', '전력경제와 경영과학', 3, '2022-1'],
      ['MD4503', '의학 행동 과학', 3, '2022-1'],
      ['CT4302', '문화기술을 위한 인공지능 설계', 3, '2022-1'],
    ];
    const d = await run(rows);
    expect(d.graduationCategory.humanities.totalCredits).toBe(21);
  });

  test('registration-system HUS/PPE tags are honoured', async () => {
    const d = await run([
      ...without(b, 'GS2544', 'GS2614', 'HS2503', 'GS2731', 'GS3786', 'GS2734', 'GS2707', 'GS2743'),
      ['HS2623', '고대 철학의 이해', 3, '2026-2'],
      ['HS2624', '서양철학사의 이해', 3, '2026-1'],
      ['HS3760', '지식재산권법의 이해', 3, '2025-1'],
      ['HS2840', '신기술 거버넌스', 3, '2025-1'],
    ]);
    expect(req(d, 'humanities-hus').acquiredCredits).toBe(6);
    expect(req(d, 'humanities-ppe').acquiredCredits).toBe(6);
  });

  test('a MOOC-delivered major course is still a major course', async () => {
    const d = await run([...without(b, 'EC4202'), ['EC4311', '(MOOC 지정) 미래 반도체', 3, '2023-1']]);
    expect(d.graduationCategory.major.totalCredits).toBe(37);
  });

  test('a cross-listed retake (GS → HS) earns credit once', async () => {
    const d = await run([...b, ['HS2544', '문화콘텐츠의 이해', 3, '2023-1', 'A+']]);
    expect(d.totalCredits).toBe(130);
  });

  test('ungraded courses never produce a final pass', async () => {
    const pending = b.map((r): Row => (r[0] === 'EC9103' || r[0] === 'EC4202' ? [r[0], r[1], r[2], r[3], ''] : r));
    const d = await run(pending);
    expect(d.overallStatus).toBe('needs_review');
    expect(req(d, 'in-progress-review').status).toBe('needs_review');
  });
});

describe('declared programs follow the handbook of the declaration year', () => {
  const ps = (codes: string[]): Row[] => codes.map((c, i): Row => [c, `물리 ${i}`, 3, '2023-1']);
  const five = ps(['PS3105', 'PS3106', 'PS3107', 'PS3203', 'PS3205']);
  const minor = async (code: string, rows: Row[], entry: number, year?: number) => {
    const d = await run(rows, entry, 'EC', {
      userMinors: [code],
      ...(year ? { minorDeclarationTerms: { [code]: { year, semester: '1' } } } : {}),
    });
    return d.fineGrainedRequirements!.filter((r) => r.program?.code === code && r.importance === 'must');
  };
  const allMet = (reqs: { status?: string }[]) => reqs.every((r) => r.status === 'satisfied');

  test('physics minor: 2023 asks for any three, 2022 and 2025 for one per field, 2026 for two groups', async () => {
    expect(allMet(await minor('PS', five, 2021, 2023))).toBe(true);
    expect(allMet(await minor('PS', five, 2021, 2022))).toBe(false);
    expect(allMet(await minor('PS', five, 2021, 2026))).toBe(false);
    const twoGroups = ps(['PS2101', 'PS3103', 'PS3105', 'PS3106', 'PS3107']);
    expect(allMet(await minor('PS', twoGroups, 2021, 2026))).toBe(true);
    expect(allMet(await minor('PS', twoGroups, 2021, 2025))).toBe(false);
  });

  test('an unknown declaration term is asked for only when it changes the outcome', async () => {
    const ask = (reqs: { id: string }[]) => reqs.some((r) => r.id === 'minor-declaration-term-PS');
    expect(ask(await minor('PS', five, 2021))).toBe(true);
    expect(ask(await minor('PS', ps(['PS2101', 'PS2102', 'PS3103', 'PS3105', 'PS3106']), 2021))).toBe(false);
    expect(ask(await minor('PS', five, 2020))).toBe(false);
  });

  test('the declaration-year handbook is cited first', async () => {
    const reqs = await minor('PS', five, 2021, 2023);
    expect(reqs[0].sourceRefs![0].manualYear).toBe(2023);
  });

  test('p.16, p.30 double major: own mandatory courses, letter grades, at most 9 shared credits', async () => {
    const mc: Row[] = ['MC2100', 'MC2101', 'MC2102', 'MC2103', 'MC3106', 'MC3107']
      .concat(['MC3201', 'MC3202', 'MC3203', 'MC3204', 'MC3205', 'MC3207'])
      .map((c): Row => [c, c, 3, '2023-1']);
    const check = async (rows: Row[]) => {
      const d = await run(rows, 2020, 'EC', { doubleMajors: ['MC'] });
      return req(d, 'double-major-credits-MC');
    };
    expect((await check(mc)).acquiredCredits).toBe(36);
    expect((await check(mc.map((r, i): Row => (i === 11 ? [r[0], r[1], 3, r[3], 'S'] : r)))).acquiredCredits).toBe(33);
    const d = await run(mc.slice(1), 2020, 'EC', { doubleMajors: ['MC'] });
    expect(req(d, 'double-major-mandatory-MC-0').status).toBe('unsatisfied');
  });

  test('p.17, p.30 advanced major lifts the 42-credit cap and asks for 54', async () => {
    const more = ['EC4213', 'EC4214', 'EC4216', 'EC4217', 'EC4218', 'EC4220'].map((c): Row => [c, c, 3, '2023-1']);
    const rows = [...base(2020), ...more];
    const plain = await run(rows);
    const advanced = await run(rows, 2020, 'EC', { advancedMajor: true });
    expect(advanced.totalCredits - plain.totalCredits).toBe(13);
    expect(req(advanced, 'advanced-major-credits').acquiredCredits).toBe(55);
  });

  test('an incomplete minor never hides that the student can graduate', async () => {
    const d = await run(base(2020), 2020, 'EC', { userMinors: ['CH'] });
    expect(d.overallStatus).toBe('satisfied');
  });
});
