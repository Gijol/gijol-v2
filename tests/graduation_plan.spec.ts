import { readFileSync } from 'fs';
import { join } from 'path';
import { uploadAndEvaluate } from '../features/graduation/usecases/uploadAndEvaluate';
import { buildNeeds, layoutPlan, splitCredits, summarizeAreas, type Picks } from '../features/graduation/plan/plan';

async function setup(file: string) {
  const mock = JSON.parse(readFileSync(join(process.cwd(), 'public/mocks/graduation', file), 'utf8'));
  const { data } = await uploadAndEvaluate(mock, { entryYear: mock.entryYear, userMajor: mock.userMajor });
  const requirements = data!.fineGrainedRequirements;
  const totalCredits = data!.totalCredits;
  const needs = buildNeeds({ requirements, totalCredits, majorCode: mock.userMajor });
  const layout = (picks: Picks = {}, takenCodes: string[] = []) =>
    layoutPlan({ needs, picks, totalCredits, finishedTerms: 5, takenCodes: new Set(takenCodes) });
  return { needs, layout, totalCredits };
}
const slots = (plan: ReturnType<typeof layoutPlan>) => plan.terms.flatMap((term) => term.slots);
const course = (credit: number, courseCode = 'XX1000') => ({ courseCode, courseName: courseCode, credit });

describe('graduation plan', () => {
  it('never leaves a one-credit remainder', () => {
    expect(splitCredits(10)).toEqual([3, 3, 4]);
    expect(splitCredits(1)).toEqual([1]);
    expect(splitCredits(-3)).toEqual([]);
  });

  it('covers both the area requirements and the 130-credit total', async () => {
    const ps = await setup('catalog-lab-uploaded-transcript-2022-1-in-progress.json');
    // 총학점은 29학점 남았지만 요건별로 모으면 30학점이다.
    expect(ps.totalCredits).toBe(101);
    expect(ps.layout().left).toBe(30);
    expect(ps.layout().terms.map((term) => term.id)).toEqual(['3-2', '4-1', '4-2']);

    const ec = await setup('catalog-lab-ec-2021.json');
    expect(ec.layout().left).toBe(130 - ec.totalCredits);
  });

  it('puts the thesis courses in the last two terms', async () => {
    const { layout } = await setup('catalog-lab-uploaded-transcript-2022-1-in-progress.json');
    const termOf = (key: string) => layout().terms.find((term) => term.slots.some((s) => s.needKey === key))?.id;
    expect(termOf('thesis-i')).toBe('4-1');
    expect(termOf('thesis-ii')).toBe('4-2');
  });

  it('sends the student to a slot that can still be filled', () => {
    const fixed = course(3, 'PS3103');
    const need = { measure: 'credits', group: 'major:', placement: 'early' } as const;
    const layout = (picks: Picks) =>
      layoutPlan({
        needs: [
          { ...need, key: 'ps3103', label: '양자물리', credits: [3], measure: 'count', source: { courses: [fixed] } },
          { ...need, key: 'major:rest', label: '전공', credits: [3, 3], source: {} },
        ],
        picks,
        totalCredits: 121,
        finishedTerms: 6,
        takenCodes: new Set(),
      });
    const firstOpen = (picks: Picks) => summarizeAreas(layout(picks)).get('major')!.firstOpenSlot!.needKey;
    const rest = slots(layout({})).find((slot) => slot.needKey === 'major:rest')!;
    expect(firstOpen({})).toBe('ps3103');
    expect(firstOpen({ [rest.id]: fixed })).toBe('major:rest');
  });

  it('opens another slot when a picked course has fewer credits', async () => {
    const { layout } = await setup('catalog-lab-uploaded-transcript-2022-1-in-progress.json');
    const id = slots(layout()).find((slot) => slot.label === '인문사회')!.id;
    const plan = layout({ [id]: course(1) });
    expect(plan.left).toBe(29);
    expect(plan.planned).toBe(1);
    expect(slots(plan).filter((slot) => slot.label === '인문사회')).toHaveLength(4);
  });

  it('counts a mandatory course as done regardless of its credits', async () => {
    const { layout } = await setup('catalog-lab-ec-2021.json');
    const sw = slots(layout()).find((slot) => slot.needKey === 'science-sw-basic')!;
    const plan = layout({ [sw.id]: course(2) });
    expect(slots(plan).filter((slot) => slot.needKey === 'science-sw-basic')).toHaveLength(1);
    expect(plan.left + plan.planned).toBe(119);
  });

  it('keeps every other slot in place while courses are added', async () => {
    const { layout } = await setup('catalog-lab-uploaded-transcript-2022-1-in-progress.json');
    const before = layout().terms.map((term) => term.slots.map((slot) => slot.id));
    const [first] = slots(layout());
    expect(layout({ [first.id]: course(3) }).terms.map((term) => term.slots.map((slot) => slot.id))).toEqual(before);
  });

  it('drops courses already on the transcript and rehomes the rest', async () => {
    const { layout } = await setup('catalog-lab-uploaded-transcript-2022-1-in-progress.json');
    const plan = layout({ 'gone#7': course(3, 'EC1111'), 'free#0': course(3, 'EC2222') }, ['EC1111']);
    expect(slots(plan).some((slot) => slot.course?.courseCode === 'EC1111')).toBe(false);
  });
});

describe('missing areas on the first screen', () => {
  it('adds up to the headline number and names what is missing', async () => {
    const { layout } = await setup('catalog-lab-uploaded-transcript-2022-1-in-progress.json');
    const plan = layout();
    const areas = summarizeAreas(plan);
    expect(Array.from(areas.values()).reduce((total, area) => total + area.credits, 0)).toBe(plan.left);
    expect(areas.get('major')?.details[0]).toBe('전공필수\u00a0PS3103, PS3104, PS3105, PS3106');
    expect(areas.get('humanities')).toMatchObject({ credits: 9, details: [] });
  });

  it('lowers only the area whose course was picked', async () => {
    const { layout } = await setup('catalog-lab-uploaded-transcript-2022-1-in-progress.json');
    const before = summarizeAreas(layout());
    const slot = before.get('humanities')!.firstOpenSlot!;
    const after = summarizeAreas(layout({ [slot.id]: course(3) }));
    expect(after.get('humanities')?.credits).toBe(6);
    expect(after.get('major')?.credits).toBe(before.get('major')?.credits);
  });
});

it('places part II of a course after part I once the names are known', async () => {
  const mock = JSON.parse(
    readFileSync(
      join(process.cwd(), 'public/mocks/graduation/catalog-lab-uploaded-transcript-2022-1-in-progress.json'),
      'utf8',
    ),
  );
  const { data } = await uploadAndEvaluate(mock, { entryYear: mock.entryYear, userMajor: mock.userMajor });
  const named = (courseCode: string, courseName: string) =>
    [courseCode, { courseCode, courseName, credit: 3 }] as const;
  const needs = buildNeeds({
    requirements: data!.fineGrainedRequirements,
    totalCredits: data!.totalCredits,
    majorCode: mock.userMajor,
    knownCourses: new Map([named('PS3103', '양자물리 I'), named('PS3104', '양자물리 II')]),
  });
  const plan = layoutPlan({ needs, picks: {}, totalCredits: 101, finishedTerms: 5, takenCodes: new Set() });
  const termOf = (label: string) => plan.terms.findIndex((term) => term.slots.some((slot) => slot.label === label));
  expect(termOf('양자물리 II')).toBeGreaterThan(termOf('양자물리 I'));
  expect(plan.left).toBe(30);
});

it('offers only the courses a required group accepts', async () => {
  const mock = JSON.parse(
    readFileSync(join(process.cwd(), 'public/mocks/graduation/catalog-lab-ai-minor-missing-term.json'), 'utf8'),
  );
  const { data } = await uploadAndEvaluate(mock, {
    entryYear: 2021,
    userMajor: 'EC',
    userMinors: ['AI'],
    minorDeclarationTerms: { AI: { year: 2022, semester: '1' } },
  });
  const needs = buildNeeds({
    requirements: data!.fineGrainedRequirements,
    totalCredits: data!.totalCredits,
    majorCode: 'EC',
  });
  const groups = Object.fromEntries(
    needs.filter((need) => /minor-mandatory/.test(need.key)).map((need) => [need.label, need.source.codes]),
  );
  expect(groups).toEqual({
    'AI융합 부전공 필수A': ['EC4209', 'AI4021', 'AI4311'],
    'AI융합 부전공 필수B': ['AI4003', 'AI4028', 'AI4501'],
  });
});
