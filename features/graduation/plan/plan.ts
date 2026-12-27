import type { FineGrainedRequirement } from '@lib/types/grad-requirements';

export const TOTAL_REQUIRED_CREDITS = 130;
const REGULAR_TERMS = 8;
const MAX_TERM_CREDITS = 19;

export type PlanCourse = { courseCode: string; courseName: string; credit: number };

/** 빈칸에 넣을 과목을 어디서 찾을지. 위에서부터 있는 것을 쓴다. */
export type CourseSource = {
  /** 이미 정해진 과목 */
  courses?: PlanCourse[];
  /** 요건이 정한 과목번호 */
  codes?: string[];
  requirementId?: string;
  categoryKey?: string;
  /** 과목번호 앞자리 */
  prefix?: string;
  /** 어떤 과목이든 넣을 수 있음 */
  anyCourse?: boolean;
};

export type Need = {
  key: string;
  label: string;
  /** 칸마다 채울 학점. 학점이 없는 요건은 0이다. */
  credits: number[];
  measure: 'credits' | 'count';
  /** 영역 전체 학점에서 남는 몫을 맡은 칸 */
  group: string;
  placement: 'early' | 'even' | 'each-term' | 'last' | 'before-last';
  source: CourseSource;
};

export type PlanSlot = {
  id: string;
  /** 요건 영역(categoryKey) */
  area: string;
  needKey: string;
  label: string;
  credit: number;
  source: CourseSource;
  course?: PlanCourse;
  /** 담은 과목이 저장된 칸. 성적표가 바뀌면 지금 칸과 다를 수 있다. */
  pickId?: string;
};

export type PlanTerm = { id: string; slots: PlanSlot[]; credits: number };
export type Plan = { terms: PlanTerm[]; left: number; openSlots: number; planned: number };
export type Picks = Record<string, PlanCourse>;

const TOTAL_IDS =
  /^(science-total|humanities-total|major-credits|minor-credits-|double-major-credits-|minor-course-count-)/;
const FREE = 'otherUncheckedClass';
const AREA_LABELS: Record<string, string> = { major: '전공', humanities: '인문사회', scienceBasic: '기초과학' };
/** 예술과 체육은 엔진에서 자유학점에 섞여 있지만 학생에게는 따로 챙길 요건이다. */
export const ARTS_SPORTS = 'artsSports';
export const isArtsSports = (requirementId: string) => requirementId === 'arts' || requirementId === 'sports';
const areaOf = (key: string, group: string) => (isArtsSports(key) ? ARTS_SPORTS : group.split(':')[0]);

const SEMESTER_SOURCES: Record<string, CourseSource> = {
  arts: { prefix: 'GS02' },
  sports: { prefix: 'GS01' },
  'etc-colloquium': { codes: ['UC9331'] },
};

/** 엔진 라벨에서 이름만 남긴다. "영어 II (2학점) ✗ 미충족" → "영어 II" */
function shortLabel(label: string): string {
  return label
    .replace(/[✓✗]/g, '')
    .replace(/미충족/g, '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*(총\s*)?학점\s*$/, '')
    .trim();
}

/** 3학점씩 나누되 1학점짜리 칸은 만들지 않는다. */
export function splitCredits(total: number): number[] {
  const parts: number[] = [];
  let left = round(total);
  while (left > 0) {
    const part = left === 4 ? 4 : Math.min(3, left);
    parts.push(part);
    left = round(left - part);
  }
  return parts;
}

/** 학기마다 다시 들을 수 있는 과목: 콜로퀴움, 예체능 실기 */
export const isRepeatable = (code: string) => /^(UC9331|GS0[12])/.test(code);

const round = (value: number) => Math.round(value * 10) / 10;
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const isOpen = (r: FineGrainedRequirement) =>
  r.importance === 'must' &&
  (r.status ? r.status === 'unsatisfied' : !r.satisfied) &&
  r.missingCredits > 0 &&
  r.id !== 'total-credits';

const codesIn = (label: string) => Array.from(new Set(label.match(/[A-Z]{2,3}\d{4}/g) ?? []));

/** 아직 채우지 못한 요건이 이름으로 지정한 과목번호 */
export const openRequirementCodes = (requirements: readonly FineGrainedRequirement[] = []): string[] =>
  Array.from(new Set(requirements.filter(isOpen).flatMap((r) => codesIn(r.label))));

export function buildNeeds({
  requirements,
  totalCredits,
  majorCode,
  knownCourses,
}: {
  requirements: FineGrainedRequirement[];
  totalCredits: number;
  majorCode: string;
  /** 과목번호만 있는 필수 요건에 이름과 학점을 붙인다. */
  knownCourses?: ReadonlyMap<string, PlanCourse>;
}): Need[] {
  const open = requirements.filter(isOpen);
  const needs: Need[] = [];

  const groups = new Map<string, FineGrainedRequirement[]>();
  open.forEach((r) => {
    const key = `${r.categoryKey}:${r.program ? `${r.program.kind}-${r.program.code}` : ''}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  });

  groups.forEach((group, groupKey) => {
    const specific = group.filter((r) => !TOTAL_IDS.test(r.id));
    const totals = group.filter((r) => TOTAL_IDS.test(r.id));

    const specificNeeds = specific.map((r): Need => {
      const codes = codesIn(r.label);
      const program = r.program ? `${r.program.label} ` : '';
      const base = {
        key: r.id,
        group: groupKey,
        // '3과목 중 1과목'처럼 과목이 정해진 필수는 그 과목만 고르게 한다.
        source: {
          requirementId: r.id,
          codes: /mandatory-rule/.test(r.id) ? (r.relatedCoursePatterns?.codePrefixes ?? codes) : codes,
          prefix: r.program?.code,
        } as CourseSource,
      };

      if (r.id === 'thesis-i' || r.id === 'thesis-ii') {
        const second = r.id === 'thesis-ii';
        const courseName = `학사논문연구 ${second ? 'II' : 'I'}`;
        return {
          ...base,
          label: courseName,
          credits: [3],
          measure: 'count',
          placement: second ? 'last' : 'before-last',
          source: { courses: [{ courseCode: `${majorCode}${second ? '9103' : '9102'}`, courseName, credit: 3 }] },
        };
      }
      const count = Array.from({ length: Math.ceil(r.missingCredits) });
      if (r.unit === 'semesters' || r.unit === 'occurrences') {
        return {
          ...base,
          label: shortLabel(r.label).replace(/^GIST대학\s*/, ''),
          credits: count.map(() => 0),
          measure: 'count',
          placement: 'each-term',
          source: { ...base.source, ...SEMESTER_SOURCES[r.id] },
        };
      }
      if (r.unit === 'courses') {
        // 들을 과목이 하나로 정해져 있으면 고르는 단계 없이 바로 담는다.
        const only = codes.length === 1 && count.length === 1 ? knownCourses?.get(codes[0]) : undefined;
        if (only)
          return {
            ...base,
            label: only.courseName,
            credits: [only.credit],
            measure: 'count',
            placement: 'early',
            source: { courses: [only] },
          };
        const single = codes.length === 1 ? ` ${codes[0]}` : '';
        return {
          ...base,
          label: /mandatory-rule/.test(r.id)
            ? r.program
              ? `${program}${/필수[A-Z]/.exec(r.label)?.[0] ?? '필수'}${single}`
              : `전공필수${single}`
            : shortLabel(r.label),
          credits: count.map(() => 3),
          measure: 'count',
          placement: 'early',
        };
      }
      return {
        ...base,
        label: program + shortLabel(r.label),
        credits: splitCredits(r.missingCredits),
        measure: 'credits',
        placement: r.categoryKey === 'humanities' || r.categoryKey === 'minor' ? 'even' : 'early',
      };
    });
    needs.push(...specificNeeds);

    const [total] = totals;
    if (!total) return;
    const missing = Math.max(...totals.map((r) => (r.unit === 'courses' ? r.missingCredits * 3 : r.missingCredits)));
    // 0이어도 남겨 둔다. 학점이 적은 과목을 담으면 모자란 만큼 여기에 칸이 생긴다.
    needs.push({
      key: `${groupKey}rest`,
      group: groupKey,
      label: total.program?.label ?? AREA_LABELS[total.categoryKey] ?? shortLabel(total.label),
      credits: splitCredits(Math.max(0, missing - sum(specificNeeds.flatMap((need) => need.credits)))),
      measure: 'credits',
      placement: total.categoryKey === 'scienceBasic' ? 'early' : 'even',
      source: {
        requirementId: total.program ? total.id : undefined,
        categoryKey: total.program ? undefined : total.categoryKey,
        prefix: total.program?.code ?? (total.categoryKey === 'major' ? majorCode : undefined),
      },
    });
  });

  needs.push({
    key: FREE,
    group: FREE,
    label: '자유선택',
    credits: splitCredits(TOTAL_REQUIRED_CREDITS - totalCredits - sum(needs.flatMap((need) => need.credits))),
    measure: 'credits',
    placement: 'even',
    source: { anyCourse: true, prefix: majorCode },
  });
  return needs;
}

export const termLabel = (index: number) => `${Math.ceil(index / 2)}-${index % 2 === 1 ? 1 : 2}`;

type Placed = PlanSlot & { term: number };

/**
 * 남은 요건을 앞으로 다닐 학기에 나눠 놓고, 사용자가 담은 과목을 제자리에 넣는다.
 * 계획은 졸업 판정을 바꾸지 않는다. 이미 들은 과목은 계획에서 뺀다.
 */
export function layoutPlan({
  needs,
  picks,
  totalCredits,
  finishedTerms,
  takenCodes,
}: {
  needs: Need[];
  picks: Picks;
  totalCredits: number;
  finishedTerms: number;
  takenCodes: ReadonlySet<string>;
}): Plan {
  const total = sum(needs.flatMap((need) => need.credits));
  const eachTerm = Math.max(0, ...needs.filter((n) => n.placement === 'each-term').map((n) => n.credits.length));
  const bothTheses = ['last', 'before-last'].every((p) => needs.some((n) => n.placement === p));
  const count = Math.max(
    REGULAR_TERMS - finishedTerms,
    Math.ceil(total / MAX_TERM_CREDITS),
    eachTerm,
    bothTheses ? 2 : 1,
  );
  const loads = Array.from({ length: count }, () => 0);
  const target = Math.ceil(total / count);

  const unused = new Map(Object.entries(picks).filter(([, course]) => !takenCodes.has(course.courseCode)));
  let placed: Placed[] = [];
  const place = (need: Need, index: number, credit: number, term: number) => {
    const id = `${need.key}#${index}`;
    const course = unused.get(id);
    unused.delete(id);
    // 칸의 학점으로만 나눈다. 과목을 담았다고 다른 칸이 자리를 옮기면 안 된다.
    loads[term] += credit;
    placed.push({
      id,
      area: areaOf(need.key, need.group),
      needKey: need.key,
      label: need.label,
      credit,
      source: need.source,
      course,
      pickId: id,
      term,
    });
  };
  /** 'II'는 'I'을 들은 다음 학기부터 놓는다. */
  const afterFirstPart = (label: string) => {
    if (!/ II$/.test(label)) return 0;
    const first = placed.find((slot) => slot.label === label.slice(0, -1));
    return first ? Math.min(first.term + 1, count - 1) : 0;
  };
  const lightest = () => loads.indexOf(Math.min(...loads));

  (['last', 'before-last', 'each-term', 'early', 'even'] as const).forEach((placement) => {
    needs
      .filter((need) => need.placement === placement)
      .forEach((need) =>
        need.credits.forEach((credit, index) => {
          const from = afterFirstPart(need.label);
          const early = loads.findIndex((load, term) => term >= from && load + credit <= target);
          const term = {
            last: count - 1,
            'before-last': Math.max(0, count - 2),
            'each-term': index % count,
            early: early >= 0 ? early : Math.max(from, lightest()),
            even: lightest(),
          }[placement];
          place(need, index, credit, term);
        }),
      );
  });

  const slotsOf = (key: string) => placed.filter((slot) => slot.needKey === key);
  const covered = (slots: Placed[]) => sum(slots.map((slot) => slot.course?.credit ?? slot.credit));

  // 성적표가 바뀌어 칸이 사라진 과목은 같은 요건의 빈칸, 그다음 자유선택으로 옮긴다.
  const moveOrphans = () =>
    Array.from(unused).forEach(([pickId, course]) => {
      const empty = placed.filter((slot) => !slot.course);
      const slot =
        empty.find((s) => s.needKey === pickId.slice(0, pickId.lastIndexOf('#'))) ??
        empty.find((s) => s.needKey === FREE);
      if (!slot) return;
      Object.assign(slot, { course, pickId });
      unused.delete(pickId);
    });

  /** 담은 과목의 학점이 칸과 다르면 남은 칸을 줄이거나 더 연다. */
  const fit = (need: Need, goal: number) => {
    let gap = round(goal - covered(slotsOf(need.key)));
    for (let index = need.credits.length; gap > 0 && index < 50; index += 1) {
      const own = slotsOf(need.key);
      const term = own.length > 0 ? Math.max(...own.map((slot) => slot.term)) : lightest();
      place(need, index, splitCredits(gap)[0], term);
      gap = round(goal - covered(slotsOf(need.key)));
    }
    while (gap < 0) {
      const last = slotsOf(need.key)
        .filter((slot) => !slot.course)
        .pop();
      if (!last) break;
      const cut = Math.min(last.credit, -gap);
      last.credit = round(last.credit - cut);
      gap = round(gap + cut);
      if (last.credit === 0) placed = placed.filter((slot) => slot !== last);
    }
  };

  needs
    .filter((need) => need.measure === 'credits' && need.key !== FREE && !need.key.endsWith('rest'))
    .forEach((need) => {
      if (covered(slotsOf(need.key)) < sum(need.credits)) fit(need, sum(need.credits));
    });
  needs
    .filter((need) => need.key.endsWith('rest'))
    .forEach((rest) => {
      const siblings = needs.filter((need) => need.group === rest.group && need !== rest);
      const goal = sum([rest, ...siblings].flatMap((need) => need.credits));
      fit(rest, Math.max(0, goal - sum(siblings.map((need) => covered(slotsOf(need.key))))));
    });
  moveOrphans();
  const free = needs.find((need) => need.key === FREE);
  if (free) {
    const others = covered(placed.filter((slot) => slot.needKey !== FREE));
    fit(free, Math.max(0, TOTAL_REQUIRED_CREDITS - totalCredits - others));
  }

  const order = new Map(needs.map((need, index) => [need.key, index]));
  const terms = loads
    .map((_, index): PlanTerm => {
      const slots = placed
        .filter((slot) => slot.term === index)
        .sort(
          (a, b) => Number(a.credit === 0) - Number(b.credit === 0) || order.get(a.needKey)! - order.get(b.needKey)!,
        );
      return { id: termLabel(finishedTerms + index + 1), slots, credits: covered(slots) };
    })
    .filter((term) => term.slots.length > 0);

  const empty = placed.filter((slot) => !slot.course);
  return {
    terms,
    left: round(sum(empty.map((slot) => slot.credit))),
    openSlots: empty.length,
    planned: round(sum(placed.map((slot) => slot.course?.credit ?? 0))),
  };
}

export type AreaPlan = {
  /** 아직 과목을 고르지 않은 학점 */
  credits: number;
  /** 계획에 담은 과목의 학점 */
  planned: number;
  /** 무엇이 부족한지. 영역 이름과 같은 말만 남으면 비운다. */
  details: string[];
  openSlots: number;
  /** 첫 빈칸 */
  firstOpenSlot?: PlanSlot;
};

/** 빈칸을 영역별로 모은다. 모든 영역의 학점을 더하면 plan.left와 같다. */
export function summarizeAreas(plan: Plan): Map<string, AreaPlan> {
  const placed = new Set(
    plan.terms
      .flatMap((term) => term.slots)
      .flatMap(({ course }) => (course && !isRepeatable(course.courseCode) ? [course.courseCode] : [])),
  );
  // 정해진 한 과목을 이미 다른 칸에 담았으면 그 칸에서는 고를 것이 없다.
  const isStuck = ({ source: { courses } }: PlanSlot) => courses?.length === 1 && placed.has(courses[0].courseCode);
  const areas = new Map<string, { area: AreaPlan; labels: Map<string, { credits: number; count: number }> }>();
  plan.terms
    .flatMap((term) => term.slots)
    .forEach((slot) => {
      const entry = areas.get(slot.area) ?? {
        area: { credits: 0, planned: 0, details: [], openSlots: 0 } as AreaPlan,
        labels: new Map<string, { credits: number; count: number }>(),
      };
      areas.set(slot.area, entry);
      if (slot.course) {
        entry.area.planned = round(entry.area.planned + slot.course.credit);
        return;
      }
      entry.area.credits = round(entry.area.credits + slot.credit);
      entry.area.openSlots += 1;
      const first = entry.area.firstOpenSlot;
      if (!first || (isStuck(first) && !isStuck(slot))) entry.area.firstOpenSlot = slot;
      const label = entry.labels.get(slot.label) ?? { credits: 0, count: 0 };
      entry.labels.set(slot.label, { credits: round(label.credits + slot.credit), count: label.count + 1 });
    });
  return new Map(
    Array.from(areas, ([key, { area, labels }]) => {
      const names = new Map<string, string[]>();
      labels.forEach(({ credits, count }, label) => {
        // "전공필수 PS3103", "전공필수 PS3104"는 앞말을 한 번만 적는다.
        const [, prefix, code] = /^(.*필수) ([A-Z]{2,3}\d{4})$/.exec(label) ?? [];
        if (prefix) return void names.set(prefix, [...(names.get(prefix) ?? []), code]);
        const amount = credits === 0 ? (count > 1 ? [`${count}번`] : []) : count > 1 ? [`${credits}학점`] : [];
        if (label === AREA_LABELS[key]) names.set('그 밖의 과목', [`${credits}학점`]);
        else names.set(label, amount);
      });
      const details = Array.from(names, ([name, parts]) => [name, parts.join(', ')].filter(Boolean).join('\u00a0'));
      const repeatsArea = labels.size === 1 && (labels.has(AREA_LABELS[key]) || key === FREE);
      return [key, { ...area, details: repeatsArea ? [] : details }];
    }),
  );
}
