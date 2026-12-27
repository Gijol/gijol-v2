import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { NextSeo } from 'next-seo';
import { BookOpen, FileCheck, Upload } from 'lucide-react';
import { graduationLayout } from '@/components/layouts/graduation-runtime';
import { GradCap, PenCircle } from '@components/brand/pen';
import { CoursePicker, PickerPanel } from '@components/dashboard/course-picker';
import { GraduationOverview } from '@components/dashboard/graduation-overview';
import { EmptyState } from '@components/dashboard/empty-state';
import { RequirementsList, type Requirement } from '@components/dashboard/requirements-list';
import { PastTerms, SemesterPlan, slotDomId } from '@components/dashboard/semester-plan';
import { UserInfoEditDialog } from '@components/dashboard/user-info-edit-dialog';
import { Button } from '@components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@components/ui/sheet';
import { Skeleton } from '@components/ui/skeleton';
import { ToastAction } from '@components/ui/toast';
import { toast } from '@components/ui/use-toast';
import type { CatalogNeedsContextSummary } from '@features/graduation/domain/types';
import {
  ARTS_SPORTS,
  isArtsSports,
  summarizeAreas,
  type PlanCourse,
  type PlanSlot,
} from '@features/graduation/plan/plan';
import { useGraduationPlan } from '@features/graduation/plan/use-graduation-plan';
import { useEnsureOutcome } from '@hooks/useEnsureOutcome';
import { useMediaQuery } from '@hooks/useMediaQuery';
import type { FineGrainedRequirement } from '@lib/types/grad-requirements';
import { extractOverallStatus } from '@utils/graduation/grad-formatter';
import { useGraduationPlanStore } from '../../lib/stores/graduation-plan.store';
import { useGraduationStore, type GradStatusExtended } from '../../lib/stores/useGraduationStore';

const DOMAIN_TO_CATEGORY_KEY: Record<string, FineGrainedRequirement['categoryKey']> = {
  '언어와 기초': 'languageBasic',
  기초과학: 'scienceBasic',
  전공: 'major',
  부전공: 'minor',
  인문사회: 'humanities',
  '연구 및 기타': 'etcMandatory',
  자유학점: 'otherUncheckedClass',
};
const NO_RECOMMENDATIONS: never[] = [];

const statusOf = (r: FineGrainedRequirement) => r.status ?? (r.satisfied ? 'satisfied' : 'unsatisfied');

function countText(rules: FineGrainedRequirement[]): string | undefined {
  const must = rules.filter((r) => r.importance === 'must');
  if (must.length === 0) return undefined;
  return `${must.length}개 중 ${must.filter((r) => statusOf(r) === 'satisfied').length}개 채움`;
}

function catalogContextFor(
  needsContext: readonly CatalogNeedsContextSummary[] = [],
  categoryKey: FineGrainedRequirement['categoryKey'],
): CatalogNeedsContextSummary[] {
  if (categoryKey !== 'major' && categoryKey !== 'minor') return [];
  return needsContext.filter(({ rule: { scope } }) => scope?.type !== 'global' && scope?.programKind === categoryKey);
}

/** 총학점과 수강 중 과목은 제목에서 이미 말하므로 영역으로 세지 않는다. */
const SAID_IN_HEADLINE = new Set(['total-credits', 'in-progress-review']);

function freeAreas(
  own: FineGrainedRequirement[],
  courses: Requirement['courses'],
  remaining: ReturnType<typeof summarizeAreas>,
): Requirement[] {
  const area = (domain: string, key: string, rules: FineGrainedRequirement[], taken: Requirement['courses']) => ({
    domain,
    remaining: remaining.get(key),
    required: 0,
    earned: taken.reduce((sum, course) => sum + (Number(course.credit) || 0), 0),
    satisfied: rules.every((r) => r.importance !== 'must' || statusOf(r) === 'satisfied'),
    messages: [],
    courses: taken,
    hasNeedsReview: rules.some((r) => statusOf(r) === 'needs_review'),
    appliedRequirements: rules,
    excludedCourses: rules.flatMap((r) => r.excludedCourses ?? []),
  });
  const artsSports = own.filter((r) => isArtsSports(r.id));
  const artsCourses = artsSports.flatMap((r) => r.matchedCourses ?? []);
  const codes = new Set(artsCourses.map((course) => course.courseCode));
  const free = area(
    '자유학점',
    'otherUncheckedClass',
    own.filter((r) => !isArtsSports(r.id) && !SAID_IN_HEADLINE.has(r.id)),
    courses.filter((course) => !codes.has(course.courseCode)),
  );
  return [
    ...(artsSports.length > 0
      ? [
          {
            ...area('예술과 체육', ARTS_SPORTS, artsSports, artsCourses),
            required: artsSports.reduce((sum, r) => sum + r.requiredCredits, 0),
            earned: artsSports.reduce((sum, r) => sum + Math.min(r.acquiredCredits, r.requiredCredits), 0),
            amount: artsSports
              .map((r) => `${r.id === 'arts' ? '예술' : '체육'} ${r.acquiredCredits} / ${r.requiredCredits}학기`)
              .join(', '),
          },
        ]
      : []),
    free,
  ];
}

function toRequirements(gradStatus: GradStatusExtended, remaining: ReturnType<typeof summarizeAreas>): Requirement[] {
  const all = gradStatus.fineGrainedRequirements ?? [];
  return (extractOverallStatus(gradStatus)?.categoriesArr ?? []).flatMap(({ domain, status }) => {
    const categoryKey = DOMAIN_TO_CATEGORY_KEY[domain];
    const own = all.filter((r) => r.categoryKey === categoryKey);
    // 부전공이 여러 개면 프로그램별 학점을 더한다.
    const programCredits =
      categoryKey === 'minor' ? own.filter((r) => /^(minor|double-major)-credits-/.test(r.id)) : [];
    const byProgram = programCredits.length > 0;
    if (categoryKey === 'minor' && own.length === 0) return [];
    if (categoryKey === 'otherUncheckedClass')
      return freeAreas(own, status?.userTakenCoursesList?.takenCourses ?? [], remaining);

    return [
      {
        domain,
        remaining: categoryKey && remaining.get(categoryKey),
        required: byProgram
          ? programCredits.reduce((sum, r) => sum + r.requiredCredits, 0)
          : (status?.minConditionCredits ?? 0),
        earned: byProgram ? programCredits.reduce((sum, r) => sum + r.acquiredCredits, 0) : (status?.totalCredits ?? 0),
        satisfied: byProgram
          ? own.filter((r) => r.importance === 'must').every((r) => statusOf(r) === 'satisfied')
          : (status?.satisfied ?? false),
        // 콜로퀴움처럼 학점이 없는 필수가 섞여 있어 학점 대신 요건 수로 적는다.
        amount: categoryKey === 'etcMandatory' ? countText(own) : undefined,
        messages: status?.messages ?? [],
        courses: byProgram
          ? programCredits.flatMap((r) => r.matchedCourses ?? [])
          : (status?.userTakenCoursesList?.takenCourses ?? []),
        hasNeedsReview: own.some((r) => statusOf(r) === 'needs_review'),
        appliedRequirements: own,
        catalogNeedsContext: catalogContextFor(gradStatus.catalogSelection?.needsContext, categoryKey),
        excludedCourses: own.flatMap((r) => r.excludedCourses ?? []),
      },
    ];
  });
}

export default function HomePage() {
  const { parsed, gradStatus, outcomeRegenerationError, regenerateOutcome } = useGraduationStore();
  // 저장된 성적표는 브라우저에만 있으므로 첫 화면은 서버와 같게 그린 뒤 채운다.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEnsureOutcome();

  return (
    <>
      <NextSeo title="내 졸업" description="졸업까지 남은 학점과 요건" noindex />
      {mounted && !parsed ? (
        <EmptyState />
      ) : mounted && gradStatus ? (
        <Graduation gradStatus={gradStatus} />
      ) : outcomeRegenerationError ? (
        <div className="py-20 text-center">
          <h1 className="text-2xl font-bold">졸업 요건을 계산하지 못했어요.</h1>
          <p className="text-muted-foreground mt-2">성적표는 그대로 있어요.</p>
          <Button className="mt-6" onClick={() => void regenerateOutcome()}>
            다시 계산하기
          </Button>
        </div>
      ) : (
        <div aria-busy="true" aria-label="졸업 요건 계산 중">
          <Skeleton className="h-14 w-72 max-w-full" />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-72" />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

HomePage.getLayout = graduationLayout;

function Graduation({ gradStatus }: { gradStatus: GradStatusExtended }) {
  const { plan, past, takenCodes } = useGraduationPlan();
  const { put, remove, replaceAll } = useGraduationPlanStore();
  const isWide = useMediaQuery('(min-width: 1024px)');
  const [userInfoOpen, setUserInfoOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [termChoice, setTermChoice] = useState<string | null>(null);
  const [preview, setPreview] = useState<PlanCourse | null>(null);
  const [drawKey, setDrawKey] = useState(0);
  const [pickRequest, setPickRequest] = useState(0);
  const focusNext = useRef<string | null>(null);
  const planRef = useRef<HTMLDivElement>(null);

  const requirements = useMemo(
    () => toRequirements(gradStatus, plan ? summarizeAreas(plan) : new Map()),
    [gradStatus, plan],
  );
  const terms = useMemo(() => plan?.terms ?? [], [plan]);
  const slots = useMemo(() => terms.flatMap((term) => term.slots.map((slot) => ({ slot, term: term.id }))), [terms]);
  const selected = slots.find(({ slot }) => slot.id === selectedId && !slot.course);
  // 시트가 닫히는 동안에도 내용이 남아 있어야 한다.
  const lastSelected = useRef(selected);
  if (selected) lastSelected.current = selected;
  const plannedIn = useMemo(
    () => new Map(slots.flatMap(({ slot, term }) => (slot.course ? [[slot.course.courseCode, term] as const] : []))),
    [slots],
  );
  const activeTerm = terms.some((term) => term.id === termChoice) ? termChoice! : (terms[0]?.id ?? '');

  // 담거나 빼면 누른 버튼이 사라진다. 키보드 위치를 같은 칸으로 돌려준다.
  useEffect(() => {
    if (!focusNext.current) return;
    document.getElementById(slotDomId(focusNext.current))?.focus({ preventScroll: true });
    focusNext.current = null;
  });

  const close = useCallback(() => {
    focusNext.current = selectedId;
    setSelectedId(null);
    setPreview(null);
  }, [selectedId]);

  if (!plan) return null;

  const notify = (title: string, before: Record<string, PlanCourse>) => {
    setDrawKey((key) => key + 1);
    toast({
      title,
      action: (
        <ToastAction
          altText="되돌리기"
          onClick={() => {
            replaceAll(before);
            setDrawKey((key) => key + 1);
          }}
        >
          되돌리기
        </ToastAction>
      ),
    });
  };

  const pick = (slot: PlanSlot, course: PlanCourse) => {
    const before = useGraduationPlanStore.getState().picks;
    put(slot.id, { courseCode: course.courseCode, courseName: course.courseName, credit: course.credit });
    setPreview(null);
    // 넓은 화면에서는 이어서 다음 빈칸을 고른다.
    const index = slots.findIndex((item) => item.slot.id === slot.id);
    const next = [...slots.slice(index + 1), ...slots.slice(0, index)].find((item) => !item.slot.course);
    if (isWide && selectedId) setSelectedId(next?.slot.id ?? null);
    else {
      focusNext.current = slot.id;
      setSelectedId(null);
    }
    notify(`${course.courseName}, ${slots[index].term}에 담았어요`, before);
  };

  const select = (slot: PlanSlot) => {
    const only = slot.source.courses;
    if (only?.length === 1) return pick(slot, only[0]);
    setPreview(null);
    if (slot.id === selectedId) return close();
    setSelectedId(slot.id);
  };

  const takeOut = (slot: PlanSlot) => {
    const before = useGraduationPlanStore.getState().picks;
    focusNext.current = slot.id;
    remove(slot.pickId ?? slot.id);
    notify(`${slot.course!.courseName}, 뺐어요`, before);
  };

  const { totalCredits, inProgressCredits = 0 } = gradStatus;
  const unmet = requirements.filter((req) => !req.satisfied).length;
  const done = gradStatus.overallStatus === 'satisfied';
  const picker = (item: NonNullable<typeof selected>) => (
    <CoursePicker
      key={item.slot.id}
      slot={item.slot}
      recommendations={gradStatus.allRecommendations ?? NO_RECOMMENDATIONS}
      takenCodes={takenCodes}
      plannedIn={plannedIn}
      onPick={(course) => pick(item.slot, course)}
      onPreview={isWide ? setPreview : undefined}
    />
  );
  const pickerTitle = (item: NonNullable<typeof selected>) => `${item.term} ${item.slot.label}`;

  return (
    <>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-2 md:mb-8 md:gap-y-4">
        <div>
          <h1 className="text-3xl leading-snug font-bold sm:text-[2.75rem]" aria-live="polite">
            {done ? (
              <span className="flex items-center gap-4">
                졸업 요건을 모두 채웠어요
                <GradCap className="w-20" />
              </span>
            ) : plan.left > 0 ? (
              <>
                졸업까지 <PenCircle drawKey={drawKey}>{plan.left}학점</PenCircle>
              </>
            ) : plan.openSlots > 0 ? (
              <>
                남은 칸 <PenCircle drawKey={drawKey}>{plan.openSlots}개</PenCircle>
              </>
            ) : plan.planned > 0 ? (
              '졸업까지 들을 과목을 다 골랐어요'
            ) : unmet === 0 ? (
              '성적이 나오면 졸업 요건을 모두 채워요'
            ) : (
              <>
                확인할 요건 <PenCircle>{unmet}개</PenCircle>
              </>
            )}
          </h1>
        </div>
        <nav aria-label="성적표와 요건 안내" className="flex flex-wrap gap-2">
          {done && (
            <Button asChild>
              <Link href="/dashboard/graduation/certificate-builder">
                <FileCheck aria-hidden="true" />
                확인서 받기
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href="/dashboard/graduation/upload?new=1">
              <Upload aria-hidden="true" />
              성적표 바꾸기
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/graduation/requirements-guide">
              <BookOpen aria-hidden="true" />
              요건 안내
            </Link>
          </Button>
        </nav>
      </header>

      <GraduationOverview
        totalCredits={totalCredits}
        inProgressCredits={inProgressCredits}
        creditsAtGraduation={totalCredits + plan.left + plan.planned}
        editAcademicInfo={(className) => (
          <UserInfoEditDialog
            open={userInfoOpen}
            onOpenChange={setUserInfoOpen}
            trigger={
              <Button variant="link" size="sm" className={className}>
                고치기
              </Button>
            }
          />
        )}
      />

      <RequirementsList
        className="mb-12"
        requirements={requirements}
        onResolveNeedsReview={() => setUserInfoOpen(true)}
        onPick={(slot) => {
          setTermChoice(slots.find((item) => item.slot.id === slot.id)?.term ?? null);
          setPreview(null);
          setSelectedId(slot.id);
          setPickRequest((count) => count + 1);
          // 고르는 곳은 아래에 있다. 눌러도 아무 일이 없는 것처럼 보이지 않게 데려간다.
          if (isWide)
            requestAnimationFrame(() =>
              planRef.current?.scrollIntoView({
                block: 'start',
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
              }),
            );
        }}
      />

      <div ref={planRef} className="grid scroll-mt-6 gap-10 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0">
          {terms.length > 0 && (
            <SemesterPlan
              terms={terms}
              activeTerm={activeTerm}
              onActiveTermChange={setTermChoice}
              selectedId={selected?.slot.id ?? null}
              preview={preview}
              onSelect={select}
              onRemove={takeOut}
            />
          )}
        </div>
        <div className="min-w-0">
          <div className="lg:sticky lg:top-6">
            {isWide && selected ? (
              <PickerPanel
                title={pickerTitle(selected)}
                focusKey={`${selected.slot.id}:${pickRequest}`}
                onClose={close}
              >
                {picker(selected)}
              </PickerPanel>
            ) : (
              <PastTerms terms={past} />
            )}
          </div>
        </div>
      </div>

      <Sheet open={!isWide && Boolean(selected)} onOpenChange={(open) => !open && close()}>
        <SheetContent
          side="bottom"
          aria-describedby={undefined}
          // 검색창에 바로 두면 휴대폰 자판이 목록을 가린다.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => event.preventDefault()}
          className="flex h-[min(80dvh,40rem)] flex-col gap-3 px-4 pt-5 pb-[calc(1rem+env(safe-area-inset-bottom))] outline-none"
        >
          {lastSelected.current && (
            <>
              <SheetHeader>
                <SheetTitle>{pickerTitle(lastSelected.current)}</SheetTitle>
              </SheetHeader>
              {picker(lastSelected.current)}
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
