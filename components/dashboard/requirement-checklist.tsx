'use client';

import { ChevronDown } from 'lucide-react';
import { PenCheck } from '@components/brand/pen';
import { Button } from '@components/ui/button';
import type { CatalogNeedsContextSummary } from '@features/graduation/domain/types';
import type {
  FineGrainedRequirement,
  RequirementEvaluationStatus,
  RequirementSource,
} from '@lib/types/grad-requirements';
import { HandbookLink } from './handbook-link';

const UNITS = { semesters: '학기', courses: '과목', occurrences: '회', credits: '학점' } as const;
const MISSING_CONTEXT: Record<string, string> = {
  program: '전공이나 부전공을 고르면 나머지 요건도 확인할 수 있어요.',
  declarationTerm: '선언 학기를 넣으면 필수 과목까지 확인할 수 있어요.',
  evaluationTerm: '판정 기준 학기가 필요해요.',
};

const statusOf = (r: FineGrainedRequirement): RequirementEvaluationStatus =>
  r.status ?? (r.satisfied ? 'satisfied' : 'unsatisfied');

/** 엔진 라벨에 붙은 판정과 현황은 오른쪽에 따로 보여주므로 이름만 남긴다. */
const cleanLabel = (label: string) =>
  label.replace(/\s*[✓✗].*$/, '').replace(/\s*\(\s*[\d.]+\s*\/\s*[\d.]+(?:학점|과목|회|학기)[^)]*\)\s*$/, '');

function visibleHint(r: FineGrainedRequirement): string | null {
  const hint = r.hint?.trim();
  if (!hint || statusOf(r) === 'satisfied') return null;
  const repeats =
    r.missingCredits > 0 &&
    hint.includes(`${r.missingCredits}${UNITS[r.unit ?? 'credits']}`) &&
    /(부족|더 필요|필요합니다|더 이수해야)/.test(hint);
  return repeats ? null : hint;
}

const sourceKey = (sourceRefs: readonly RequirementSource[] = []) =>
  sourceRefs.map((source) => `${source.manualYear}-${source.page}`).join('|');

function Sources({ sourceRefs = [] }: { sourceRefs?: readonly RequirementSource[] }) {
  const unique = Array.from(new Map(sourceRefs.map((s) => [`${s.manualYear}-${s.page}`, s])).values());
  if (unique.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 pb-3 text-sm">
      {unique.map((source) => (
        <li key={`${source.manualYear}-${source.page}`}>
          <HandbookLink year={source.manualYear} page={source.page} />
        </li>
      ))}
    </ul>
  );
}

function RequirementRow({
  requirement: r,
  courseCount,
}: {
  requirement: FineGrainedRequirement;
  courseCount?: number;
}) {
  const status = statusOf(r);
  const hint = visibleHint(r);
  // 영역의 과목 전체가 인정됐으면 아래 '들은 과목'과 같은 목록이라 다시 적지 않는다.
  const matched = r.matchedCourses?.length === courseCount ? [] : (r.matchedCourses ?? []);
  return (
    <li className="py-2.5">
      <div className="flex items-baseline justify-between gap-4">
        <p className="min-w-0 leading-snug">{cleanLabel(r.label)}</p>
        {status === 'satisfied' ? (
          <PenCheck label="충족" className="self-center" />
        ) : (
          <strong className="pen-mark shrink-0 text-sm">
            {status === 'needs_review'
              ? '확인 필요'
              : r.missingCredits > 0
                ? `${r.missingCredits}${UNITS[r.unit ?? 'credits']} 부족`
                : '미충족'}
          </strong>
        )}
      </div>
      {hint && <p className="mt-1 text-sm text-pretty text-slate-700">{hint}</p>}
      {matched.length > 0 && matched.length <= 2 && (
        <p className="text-muted-foreground mt-0.5 text-sm">{matched.map((course) => course.courseName).join(', ')}</p>
      )}
      {matched.length > 2 && (
        <details className="text-muted-foreground mt-0.5 text-sm">
          <summary className="hover:text-foreground w-fit py-3 pointer-fine:py-0">
            인정된 과목 {matched.length}개
          </summary>
          <p className="mt-1 text-pretty">{matched.map((course) => course.courseName).join(', ')}</p>
        </details>
      )}
    </li>
  );
}

/** 편람 쪽수가 같은 요건은 묶어서 근거를 한 번만 적는다. */
function RequirementRows({ items, courseCount }: { items: FineGrainedRequirement[]; courseCount?: number }) {
  const bySource = new Map<string, FineGrainedRequirement[]>();
  items.forEach((r) => bySource.set(sourceKey(r.sourceRefs), [...(bySource.get(sourceKey(r.sourceRefs)) ?? []), r]));
  return (
    <div className="divide-border border-border divide-y border-y">
      {Array.from(bySource.entries()).map(([key, group]) => (
        <div key={key}>
          <ul>
            {group.map((r) => (
              <RequirementRow key={r.id} requirement={r} courseCount={courseCount} />
            ))}
          </ul>
          <Sources sourceRefs={group[0].sourceRefs} />
        </div>
      ))}
    </div>
  );
}

export function RequirementChecklist({
  requirements: allRequirements = [],
  needsContext = [],
  messages = [],
  courseCount,
  onResolveNeedsReview,
}: {
  requirements?: FineGrainedRequirement[];
  needsContext?: CatalogNeedsContextSummary[];
  messages?: string[];
  courseCount?: number;
  onResolveNeedsReview?: () => void;
}) {
  // 근거도 없고 이미 충족한 항목은 확인할 것이 없으므로 뺀다.
  // 선언 학기가 없다는 안내는 위에서 한 번 하므로 요건 줄로 다시 세우지 않는다.
  const missing = Array.from(new Set(needsContext.flatMap((item) => item.missingContext)));
  const requirements = allRequirements.filter(
    (r) =>
      ((r.sourceRefs?.length ?? 0) > 0 || statusOf(r) !== 'satisfied') &&
      !(missing.includes('declarationTerm') && /declaration-term/.test(r.id)),
  );
  const normalize = (text: string) => cleanLabel(text.trim().replace(/\s*-\s*확인 필요\s*$/, ''));
  const known = new Set(
    [...allRequirements.map((r) => r.label), ...needsContext.map((n) => n.rule.label ?? '')].map(normalize),
  );
  const extra = Array.from(new Set(messages.map((m) => m.trim()))).filter(
    (m) => m && !/^(미충족|충족됨) —/.test(m) && !m.includes('필수 이수학점이 없는') && !known.has(normalize(m)),
  );
  if (requirements.length + needsContext.length + extra.length === 0) return null;

  // 부전공이 여러 개면 프로그램마다 따로 묶어 어느 쪽 요건인지 헷갈리지 않게 한다.
  const programs = Array.from(new Set(requirements.map((r) => r.program?.label ?? '')));

  return (
    <section aria-label="요건 판정과 학사편람 근거" className="mb-8 space-y-6">
      {(needsContext.length > 0 || extra.length > 0 || onResolveNeedsReview) && (
        <div className="space-y-3">
          {/* 같은 정보가 없어 미뤄진 요건이 여럿이어도 안내는 한 번만 한다. */}
          {missing.map((context) => (
            <p key={context}>{MISSING_CONTEXT[context] ?? '학적 정보를 더 넣으면 나머지 요건도 확인할 수 있어요.'}</p>
          ))}
          {extra.map((message) => (
            <p key={message} className="text-sm text-slate-700">
              {message}
            </p>
          ))}
          {onResolveNeedsReview && (
            <Button type="button" variant="outline" size="sm" onClick={onResolveNeedsReview}>
              학적 정보 고치기
            </Button>
          )}
        </div>
      )}
      {programs.map((program) => {
        const items = requirements.filter((r) => (r.program?.label ?? '') === program);
        const open = items
          .filter((r) => statusOf(r) !== 'satisfied')
          .sort((a, b) => Number(statusOf(a) === 'needs_review') - Number(statusOf(b) === 'needs_review'));
        const met = items.filter((r) => statusOf(r) === 'satisfied');
        return (
          <div key={program} className="space-y-4">
            {program && programs.length > 1 && <h3 className="font-bold">{program}</h3>}
            {open.length > 0 && <RequirementRows items={open} courseCount={courseCount} />}
            {met.length > 0 &&
              (open.length > 0 ? (
                <details className="group">
                  <summary className="hover:bg-muted flex min-h-11 items-center justify-between rounded-lg px-2 transition-colors [&::-webkit-details-marker]:hidden">
                    채운 요건 {met.length}개
                    <ChevronDown
                      aria-hidden="true"
                      className="text-muted-foreground size-5 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
                    />
                  </summary>
                  <div className="mt-2">
                    <RequirementRows items={met} courseCount={courseCount} />
                  </div>
                </details>
              ) : (
                <RequirementRows items={met} courseCount={courseCount} />
              ))}
          </div>
        );
      })}
      {requirements.some((r) => r.includesInProgress) && (
        <p className="text-muted-foreground text-sm">성적이 나오지 않은 과목을 포함한 결과예요.</p>
      )}
    </section>
  );
}
