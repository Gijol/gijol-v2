import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useGraduationStore } from '@/lib/stores/useGraduationStore';
import { useTimetableStore } from '@/lib/stores/timetable.store';
import { useTimetablePlanStore } from '@/lib/stores/timetable-plan.store';
import type { TimetableSourceManifestEntry } from '@/features/course-catalog/timetable-sources';
import { formatCourseTerm } from '@/features/course-catalog/offering-view';
import type { TimetablePlanAlternative, TimetableSectionInfoStatus } from '@/lib/types/timetable-plan';
import type { TakenCourseType } from '@/lib/types/grad';
import type { SectionOffering, SelectedSection } from '@/lib/types/timetable';
import { normalizeCourseCode } from '@/features/course-catalog/normalize';
import { createSectionKey } from '@/features/timetable/plan-model';
import { getNextColor } from '@/features/timetable/selectors';
import { fetchTimetableSectionsByCourseCodes } from '@/features/timetable/hooks/useTimetableSectionBrowser';
import { DashboardPageShell, PageHeader, SectionHeader } from '@/components/dashboard/page-shell';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';
import { Plus, Star, Trash2 } from 'lucide-react';
import { DeletePlanDialog } from './DeletePlanDialog';
import { MiniWeek } from './MiniWeek';

interface TimetableHomeProps {
  defaultTerm: string;
  timetableSources: readonly TimetableSourceManifestEntry[];
}

interface CompletedTermSummary {
  key: string;
  term: string | null;
  label: string;
  year: number;
  semester: string;
  count: number;
  credits: number;
  courses: TakenCourseType[];
  source?: TimetableSourceManifestEntry;
}

interface CompletedImportState {
  termKey: string;
  status: 'loading' | 'error';
  message?: string;
}

function getSectionInfoStatus(
  term: string,
  timetableSources: readonly TimetableSourceManifestEntry[],
): TimetableSectionInfoStatus {
  const source = timetableSources.find((entry) => entry.term === term);
  return source && source.count > 0 ? 'available' : 'unpublished';
}

function semesterRank(semester: string): number {
  if (semester.includes('봄') || semester === '1' || semester.includes('1학기')) return 1;
  if (semester.includes('여름')) return 2;
  if (semester.includes('가을') || semester === '2' || semester.includes('2학기')) return 3;
  if (semester.includes('겨울')) return 4;
  return 0;
}

function resolveTakenCourseTerm(course: TakenCourseType): string | null {
  const semester = String(course.semester ?? '');
  if (semester.includes('봄') || semester === '1' || semester.includes('1학기')) return `${course.year}-1`;
  if (semester.includes('가을') || semester === '2' || semester.includes('2학기')) return `${course.year}-2`;
  return null;
}

function getSelectedSectionCount(plan: TimetablePlanAlternative): number {
  return plan.candidates.filter((candidate) => candidate.selectedSection).length;
}

function getPlanCredits(plan: TimetablePlanAlternative): number {
  return plan.candidates.reduce((sum, candidate) => {
    const selectedCredits = candidate.selectedSection?.snapshot.hours?.credits;
    return sum + (selectedCredits ?? candidate.credits ?? 0);
  }, 0);
}

export function TimetableHome({ defaultTerm, timetableSources }: TimetableHomeProps) {
  const router = useRouter();
  const takenCourses = useGraduationStore((state) => state.takenCourses);
  const legacySavedTimetables = useTimetableStore((state) => state.savedTimetables);
  const termGroups = useTimetablePlanStore((state) => state.termGroups);
  const plans = useTimetablePlanStore((state) => state.plans);
  const ensureTermGroup = useTimetablePlanStore((state) => state.ensureTermGroup);
  const createPlan = useTimetablePlanStore((state) => state.createPlan);
  const deletePlan = useTimetablePlanStore((state) => state.deletePlan);
  const setRepresentativePlan = useTimetablePlanStore((state) => state.setRepresentativePlan);
  const importLegacyPlan = useTimetablePlanStore((state) => state.importLegacyPlan);

  // 저장된 시간표를 읽기 전에 ‘없어요’가 보이지 않게 한다.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [legacyImportName, setLegacyImportName] = useState<string | null>(null);
  const [legacyImportTerm, setLegacyImportTerm] = useState(defaultTerm);
  const [planToDelete, setPlanToDelete] = useState<TimetablePlanAlternative | null>(null);
  const [completedImportState, setCompletedImportState] = useState<CompletedImportState | null>(null);

  const currentTerm = defaultTerm || timetableSources[0]?.term || '';
  const currentStatus = getSectionInfoStatus(currentTerm, timetableSources);

  useEffect(() => {
    if (currentTerm) {
      ensureTermGroup(currentTerm, currentStatus);
    }
  }, [currentStatus, currentTerm, ensureTermGroup]);

  const currentGroup = termGroups[currentTerm];
  const currentPlans = useMemo(
    () =>
      (currentGroup?.planIds ?? [])
        .map((planId) => plans[planId])
        .filter((plan): plan is TimetablePlanAlternative => Boolean(plan))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [currentGroup?.planIds, plans],
  );
  const previousPlans = useMemo(
    () =>
      Object.values(plans)
        .filter((plan): plan is TimetablePlanAlternative => Boolean(plan) && plan.term !== currentTerm)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [currentTerm, plans],
  );
  const legacyEntries = useMemo(
    () =>
      Object.entries(legacySavedTimetables)
        .map(([name, value]) => ({ name, ...value }))
        .sort((a, b) => b.savedAt - a.savedAt),
    [legacySavedTimetables],
  );

  const completedTermSummaries = useMemo(() => {
    const sourcesByTerm = new Map(timetableSources.map((source) => [source.term, source]));
    const byTerm = new Map<string, CompletedTermSummary>();

    takenCourses.forEach((course) => {
      const term = resolveTakenCourseTerm(course);
      const key = term ?? `${course.year}-${course.semester}`;
      const source = term ? sourcesByTerm.get(term) : undefined;
      const current = byTerm.get(key) ?? {
        key,
        term,
        source,
        label: source?.label ?? `${course.year} ${course.semester}`,
        year: course.year,
        semester: course.semester,
        count: 0,
        credits: 0,
        courses: [],
      };

      byTerm.set(key, {
        ...current,
        count: current.count + 1,
        credits: current.credits + (Number(course.credit) || 0),
        courses: [...current.courses, course],
      });
    });

    return Array.from(byTerm.values())
      .sort((a, b) => b.year - a.year || semesterRank(b.semester) - semesterRank(a.semester))
      .filter(
        (summary) =>
          (summary.source?.count ?? 0) > 0 && !Object.values(plans).some((plan) => plan?.term === summary.term),
      );
  }, [plans, takenCourses, timetableSources]);

  const openPlan = (planId: string) => {
    void router.push(`/dashboard/timetable/${planId}`);
  };

  const createNewPlan = () => {
    const planId = createPlan(currentTerm, currentStatus);
    void router.push(`/dashboard/timetable/${planId}`);
  };

  const createCompletedPlanFromTranscript = async (summary: CompletedTermSummary) => {
    if (!summary.term) return;

    setCompletedImportState({ termKey: summary.key, status: 'loading' });

    try {
      const sections = await fetchTimetableSectionsByCourseCodes(
        summary.term,
        summary.courses.map((course) => course.courseCode),
      );
      const sectionsByCode = new Map<string, SectionOffering>();

      sections.forEach((section) => {
        const code = normalizeCourseCode(section.course_code);
        if (code && !sectionsByCode.has(code)) {
          sectionsByCode.set(code, section);
        }
      });

      const usedCodes = new Set<string>();
      const selectedSections: SelectedSection[] = [];

      summary.courses.forEach((course) => {
        const code = normalizeCourseCode(course.courseCode);
        if (!code || usedCodes.has(code)) return;
        const section = sectionsByCode.get(code);
        if (!section) return;

        usedCodes.add(code);
        selectedSections.push({
          id: createSectionKey(section),
          section,
          color: getNextColor(selectedSections.map((selected) => selected.color)),
        });
      });

      if (selectedSections.length === 0) {
        throw new Error('No matching sections found');
      }

      const planId = importLegacyPlan({
        name: summary.label,
        term: summary.term,
        selectedSections,
        sectionInfoStatus: 'available',
      });

      setCompletedImportState(null);

      openPlan(planId);
    } catch (error) {
      console.error('Failed to create completed timetable from transcript', error);
      setCompletedImportState({
        termKey: summary.key,
        status: 'error',
        message: '이 학기의 강의 정보에서 들은 과목을 찾지 못했어요.',
      });
    }
  };

  const confirmLegacyImport = () => {
    if (!legacyImportName) return;
    const legacy = legacySavedTimetables[legacyImportName];
    if (!legacy) return;
    const status = getSectionInfoStatus(legacyImportTerm, timetableSources);
    const planId = importLegacyPlan({
      name: legacyImportName,
      term: legacyImportTerm,
      selectedSections: legacy.selectedSections,
      sectionInfoStatus: status,
    });
    setLegacyImportName(null);
    void router.push(`/dashboard/timetable/${planId}`);
  };

  const planFacts = (plan: TimetablePlanAlternative) =>
    plan.candidates.length === 0
      ? '담은 과목 없음'
      : `${getSelectedSectionCount(plan) || plan.candidates.length}과목 ${getPlanCredits(plan)}학점`;

  return (
    <DashboardPageShell className="space-y-12">
      <section>
        <PageHeader
          title={`${formatCourseTerm(currentTerm)} 시간표`}
          description={currentStatus === 'unpublished' ? '아직 강의 정보가 공개되지 않았어요.' : undefined}
          actions={
            currentPlans.length > 0 &&
            mounted && (
              <Button onClick={createNewPlan} disabled={!currentTerm}>
                <Plus aria-hidden="true" />새 시간표
              </Button>
            )
          }
        />
        {!mounted ? (
          <div className="min-h-32" />
        ) : currentPlans.length === 0 ? (
          <button
            type="button"
            onClick={createNewPlan}
            disabled={!currentTerm}
            className="border-input hover:border-primary hover:bg-accent text-primary flex min-h-32 w-full touch-manipulation items-center justify-center gap-2 rounded-lg border border-dashed font-bold transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 motion-reduce:active:scale-100"
          >
            <Plus aria-hidden="true" className="size-5" />새 시간표
          </button>
        ) : (
          <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {currentPlans.map((plan) => {
              const isMain = currentGroup?.representativePlanId === plan.id;
              return (
                <li key={plan.id} className="relative">
                  <MiniWeek plan={plan} />
                  <div className="mt-2 flex items-center">
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-bold">
                        <Link
                          href={`/dashboard/timetable/${plan.id}`}
                          className="hover:text-primary transition-colors after:absolute after:inset-0"
                        >
                          {plan.name}
                        </Link>
                      </h2>
                      <p className="text-muted-foreground text-sm">{planFacts(plan)}</p>
                    </div>
                    {/* 하나뿐이면 고를 것이 없다. */}
                    {currentPlans.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className={cn('relative', isMain && 'text-primary')}
                        aria-pressed={isMain}
                        aria-label={`${plan.name} 대표 시간표`}
                        title="대표 시간표"
                        onClick={() => setRepresentativePlan(currentTerm, plan.id)}
                      >
                        <Star aria-hidden="true" fill={isMain ? 'currentColor' : 'none'} />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="relative"
                      aria-label={`${plan.name} 삭제`}
                      onClick={() => setPlanToDelete(plan)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {previousPlans.length + completedTermSummaries.length + legacyEntries.length > 0 && (
        <section>
          <SectionHeader title="지난 시간표" />
          <ul className="border-border divide-border divide-y border-y">
            {previousPlans.map((plan) => (
              <li key={plan.id} className="flex min-h-14 items-center gap-3 px-2">
                <p className="min-w-0 flex-1 truncate">
                  <strong>{plan.name}</strong>
                  <span className="text-muted-foreground ml-2 text-sm">
                    {plan.name !== formatCourseTerm(plan.term) && `${formatCourseTerm(plan.term)}, `}
                    {planFacts(plan)}
                  </span>
                </p>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/dashboard/timetable/${plan.id}`}>열기</Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`${plan.name} 삭제`}
                  onClick={() => setPlanToDelete(plan)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            ))}
            {completedTermSummaries.map((summary) => {
              const state = completedImportState?.termKey === summary.key ? completedImportState : null;
              return (
                <li key={summary.key} className="flex min-h-14 flex-wrap items-center gap-x-3 px-2 py-2">
                  <p className="min-w-0 flex-1 truncate">
                    <strong>{summary.label}</strong>
                    <span className="text-muted-foreground ml-2 text-sm">
                      {summary.count}과목 {summary.credits}학점
                    </span>
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`${summary.label} 시간표 열기`}
                    disabled={state?.status === 'loading'}
                    onClick={() => void createCompletedPlanFromTranscript(summary)}
                  >
                    {state?.status === 'loading' ? '여는 중' : '열기'}
                  </Button>
                  {state?.status === 'error' && (
                    <p role="alert" className="text-destructive w-full text-sm">
                      {state.message}
                    </p>
                  )}
                </li>
              );
            })}
            {legacyEntries.map((entry) => (
              <li key={entry.name} className="flex min-h-14 items-center gap-3 px-2">
                <p className="min-w-0 flex-1 truncate">
                  <strong>{entry.name}</strong>
                  <span className="text-muted-foreground ml-2 text-sm">
                    {entry.selectedSections.length}과목, 학기 정보 없음
                  </span>
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setLegacyImportName(entry.name);
                    setLegacyImportTerm(currentTerm);
                  }}
                >
                  학기 정하기
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DeletePlanDialog
        name={planToDelete?.name ?? null}
        onCancel={() => setPlanToDelete(null)}
        onConfirm={() => {
          if (planToDelete) deletePlan(planToDelete.id);
          setPlanToDelete(null);
        }}
      />
      <Dialog open={legacyImportName !== null} onOpenChange={(open) => !open && setLegacyImportName(null)}>
        <DialogContent className="max-w-md" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>어느 학기 시간표인가요?</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="legacy-term">학기</Label>
            <NativeSelect
              id="legacy-term"
              value={legacyImportTerm}
              onChange={(event) => setLegacyImportTerm(event.target.value)}
            >
              {timetableSources.map((source) => (
                <option key={source.term} value={source.term}>
                  {source.label || formatCourseTerm(source.term)}
                </option>
              ))}
            </NativeSelect>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLegacyImportName(null)}>
              취소
            </Button>
            <Button onClick={confirmLegacyImport}>가져오기</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardPageShell>
  );
}
