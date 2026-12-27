import { formatCourseTerm } from './offering-view';

const SEASONS: Record<string, number> = { '1': 1, spring: 1, summer: 2, '2': 3, fall: 3, winter: 4 };

/** "2026-2", "2025-summer"처럼 적힌 학기를 시간 순서로 비교할 수 있는 수로 바꾼다. */
export function termOrder(term: string): number {
  const [, year, season] = /^(\d{4})(?:-(\w+))?/.exec(term) ?? [];
  return year ? Number(year) * 10 + (SEASONS[season ?? ''] ?? 0) : 0;
}

export const sortTermsNewest = (terms: readonly string[]): string[] =>
  [...terms].sort((a, b) => termOrder(b) - termOrder(a));

/** 가장 최근에 열린 학기. 지금도 열리는 과목인지 짐작할 수 있게 한다. */
export function offeringText(terms: readonly string[]): string {
  const [latest] = sortTermsNewest(terms);
  if (!latest) return '개설 기록 없음';
  return Number(latest.slice(0, 4)) === new Date().getFullYear()
    ? `${formatCourseTerm(latest)} 개설`
    : `최근 ${formatCourseTerm(latest)}`;
}
