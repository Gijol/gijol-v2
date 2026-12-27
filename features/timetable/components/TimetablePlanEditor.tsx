import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import type { SectionOffering } from '@/lib/types/timetable';
import { useTimetablePlanStore } from '@/lib/stores/timetable-plan.store';
import type { TimetableSourceManifestEntry } from '@/features/course-catalog/timetable-sources';
import { formatCourseTerm } from '@/features/course-catalog/offering-view';
import {
  getScheduledSpansFromPlan,
  getSelectedSectionKeysFromPlan,
  getSelectedSectionsFromPlan,
  createSectionKey,
} from '@/features/timetable/plan-model';
import { checkConflict } from '@/features/timetable/conflict';
import { sectionToSpans } from '@/features/timetable/selectors';
import { AvailabilityWithPreview } from './AvailabilityWithPreview';
import { PlanCourseSidebar } from './PlanCourseSidebar';
import { ManualCourseDialog } from './ManualCourseDialog';
import { useMediaQuery } from '@/lib/hooks/useMediaQuery';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { ArrowLeft, Plus, Star, Trash2 } from 'lucide-react';
import { DeletePlanDialog } from './DeletePlanDialog';

interface TimetablePlanEditorProps {
  planId: string;
  timetableSources: readonly TimetableSourceManifestEntry[];
}

function getSectionInfoStatus(term: string, timetableSources: readonly TimetableSourceManifestEntry[]) {
  const source = timetableSources.find((entry) => entry.term === term);
  return source && source.count > 0 ? 'available' : 'unpublished';
}

function formatMeetings(section: SectionOffering): string {
  if (section.meetings.length === 0) return '시간 미정';
  const dayLabels: Record<string, string> = {
    MON: '월',
    TUE: '화',
    WED: '수',
    THU: '목',
    FRI: '금',
    SAT: '토',
    SUN: '일',
  };
  return section.meetings
    .map(
      (meeting) =>
        `${dayLabels[meeting.day] ?? meeting.day} ${meeting.start}~${meeting.end}${meeting.room ? ` ${meeting.room}` : ''}`,
    )
    .join(' / ');
}

function timeToMinutesValue(time: string): number | null {
  const [hour, minute] = time.split(':').map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  return hour * 60 + minute;
}

function minutesToTime(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function getTimetableRange(scheduledSpans: readonly { start_time: string; end_time: string }[]) {
  const startTimes: number[] = [];
  const endTimes: number[] = [];

  scheduledSpans.forEach((span) => {
    const start = timeToMinutesValue(span.start_time);
    const end = timeToMinutesValue(span.end_time);
    if (start !== null) startTimes.push(start);
    if (end !== null) endTimes.push(end);
  });

  const fallbackStart = 9 * 60;
  const fallbackEnd = 19 * 60;
  const earliest = Math.min(fallbackStart, ...startTimes);
  const latest = Math.max(fallbackEnd, ...endTimes);
  const roundedStart = Math.floor(earliest / 30) * 30;
  const roundedEnd = Math.ceil(latest / 30) * 30;

  return {
    startTime: minutesToTime(Math.max(0, roundedStart)),
    endTime: minutesToTime(Math.min(24 * 60, roundedEnd)),
  };
}

export function TimetablePlanEditor({ planId, timetableSources }: TimetablePlanEditorProps) {
  const router = useRouter();
  const plan = useTimetablePlanStore((state) => state.plans[planId]);
  const termGroup = useTimetablePlanStore((state) => (plan ? state.termGroups[plan.term] : undefined));
  const ensureTermGroup = useTimetablePlanStore((state) => state.ensureTermGroup);
  const renamePlan = useTimetablePlanStore((state) => state.renamePlan);
  const deletePlan = useTimetablePlanStore((state) => state.deletePlan);
  const setRepresentativePlan = useTimetablePlanStore((state) => state.setRepresentativePlan);
  const clearSelectedSectionByKey = useTimetablePlanStore((state) => state.clearSelectedSectionByKey);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [previewSection, setPreviewSection] = useState<SectionOffering | null>(null);
  const [isCourseSheetOpen, setIsCourseSheetOpen] = useState(false);
  const [detailSectionKey, setDetailSectionKey] = useState<string | null>(null);

  const sectionStatus = plan ? getSectionInfoStatus(plan.term, timetableSources) : 'unpublished';
  const sectionsAvailable = sectionStatus === 'available';

  useEffect(() => {
    if (plan) {
      ensureTermGroup(plan.term, sectionStatus);
    }
  }, [ensureTermGroup, plan, sectionStatus]);

  const selectedSections = useMemo(() => (plan ? getSelectedSectionsFromPlan(plan) : []), [plan]);
  const scheduledSpans = useMemo(() => (plan ? getScheduledSpansFromPlan(plan) : []), [plan]);
  const selectedSectionKeys = useMemo(() => (plan ? getSelectedSectionKeysFromPlan(plan) : new Set<string>()), [plan]);
  const previewSpans = useMemo(() => {
    // 이미 담은 강의는 미리보기를 겹쳐 그리지 않는다. 자기 자신과 겹친다고 나온다.
    if (!previewSection || selectedSectionKeys.has(createSectionKey(previewSection))) return [];
    const isConflict = checkConflict(previewSection, scheduledSpans);
    const tempSelected = {
      id: 'preview',
      section: previewSection,
      color: isConflict ? 'rgba(239, 68, 68, 0.5)' : 'rgba(100, 116, 139, 0.5)',
    };
    const spans = sectionToSpans(tempSelected, 'preview');
    spans.forEach((span) => {
      span.color = tempSelected.color;
    });
    return spans;
  }, [previewSection, scheduledSpans, selectedSectionKeys]);

  const selectedDetail = useMemo(
    () => selectedSections.find((selected) => selected.id === detailSectionKey)?.section,
    [detailSectionKey, selectedSections],
  );

  const totalCredits = selectedSections.reduce((sum, selected) => sum + (selected.section.hours?.credits ?? 0), 0);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const isRepresentative = !!plan && termGroup?.representativePlanId === plan.id;
  const timetableRange = useMemo(
    () => getTimetableRange([...scheduledSpans, ...previewSpans]),
    [previewSpans, scheduledSpans],
  );

  if (!plan) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-bold">시간표를 찾을 수 없어요</h1>
        <Button asChild>
          <Link href="/dashboard/timetable">시간표 목록</Link>
        </Button>
      </div>
    );
  }

  const hasMultiplePlans = (termGroup?.planIds.length ?? 0) > 1;
  const courseList = (
    <PlanCourseSidebar
      planId={plan.id}
      term={plan.term}
      scheduledSpans={scheduledSpans}
      selectedSectionKeys={selectedSectionKeys}
      onPreview={setPreviewSection}
    />
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center gap-x-1 gap-y-1 px-2 py-2 md:gap-x-2 md:px-5 md:py-3">
        <Button variant="ghost" size="icon" aria-label="시간표 목록으로" asChild>
          <Link href="/dashboard/timetable">
            <ArrowLeft aria-hidden="true" />
          </Link>
        </Button>
        <div className="min-w-0 flex-1 basis-28">
          <Input
            aria-label="시간표 이름"
            name="timetable-plan-name"
            autoComplete="off"
            value={plan.name}
            onChange={(event) => renamePlan(plan.id, event.target.value)}
            className="hover:border-input max-w-80 border-transparent px-1 text-lg font-bold md:px-2 pointer-fine:h-9"
          />
          <p className="text-muted-foreground px-1 text-sm md:px-2" aria-live="polite">
            {[
              // 이름이 이미 학기면 한 번만 쓴다.
              plan.name !== formatCourseTerm(plan.term) && formatCourseTerm(plan.term),
              (selectedSections.length > 0 || plan.name === formatCourseTerm(plan.term)) && `${totalCredits}학점`,
            ]
              .filter(Boolean)
              .join(', ')}
          </p>
        </div>
        {hasMultiplePlans && (
          <Button
            variant="ghost"
            size="icon"
            className={isRepresentative ? 'text-primary' : undefined}
            onClick={() => !isRepresentative && setRepresentativePlan(plan.term, plan.id)}
            aria-label="대표 시간표"
            aria-pressed={isRepresentative}
            title="대표 시간표"
          >
            <Star aria-hidden="true" fill={isRepresentative ? 'currentColor' : 'none'} />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          aria-label="시간표 삭제"
          title="시간표 삭제"
          onClick={() => setIsDeleteOpen(true)}
        >
          <Trash2 aria-hidden="true" />
        </Button>
        <ManualCourseDialog planId={plan.id} />
      </header>

      <div className="grid min-h-0 flex-1 gap-5 px-3 pb-3 md:px-5 md:pb-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-h-0 flex-col gap-3">
          <AvailabilityWithPreview
            scheduledSpans={scheduledSpans}
            previewSpans={previewSpans}
            startTime={timetableRange.startTime}
            endTime={timetableRange.endTime}
            timeIncrements={30}
            days={['월', '화', '수', '목', '금', '토', '일']}
            onRemoveSpan={clearSelectedSectionByKey.bind(null, plan.id)}
            onSpanClick={setDetailSectionKey}
            hideWeekends
            showEmptyHint={sectionsAvailable}
            className="min-h-0 flex-1"
          />
          {sectionsAvailable && (
            <Button className="shrink-0 lg:hidden" onClick={() => setIsCourseSheetOpen(true)}>
              <Plus aria-hidden="true" />
              강의 담기
            </Button>
          )}
          {!sectionsAvailable && (
            <p className="text-muted-foreground shrink-0 text-center text-sm lg:hidden">
              이 학기 강의 정보가 아직 없어요.
            </p>
          )}
        </div>

        {isDesktop && (
          <aside aria-label="강의 목록" className="min-h-0">
            {sectionsAvailable ? (
              courseList
            ) : (
              <p className="text-muted-foreground py-16 text-center">이 학기 강의 정보가 아직 없어요.</p>
            )}
          </aside>
        )}
      </div>

      {!isDesktop && (
        <Sheet open={isCourseSheetOpen} onOpenChange={setIsCourseSheetOpen}>
          <SheetContent side="bottom" className="flex h-[86dvh] flex-col overflow-hidden" aria-describedby={undefined}>
            <SheetTitle>강의 담기</SheetTitle>
            <div className="min-h-0 flex-1">{courseList}</div>
          </SheetContent>
        </Sheet>
      )}

      <DeletePlanDialog
        name={isDeleteOpen ? plan.name : null}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={() => {
          deletePlan(plan.id);
          void router.push('/dashboard/timetable');
        }}
      />

      <Dialog open={!!selectedDetail} onOpenChange={(open) => !open && setDetailSectionKey(null)}>
        <DialogContent className="max-w-md" aria-describedby={undefined}>
          {selectedDetail && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedDetail.title}</DialogTitle>
              </DialogHeader>
              <div className="space-y-1">
                <p className="text-muted-foreground text-sm">
                  {selectedDetail.course_code}-{selectedDetail.section}, {selectedDetail.hours?.credits ?? 0}학점
                </p>
                <p>{formatMeetings(selectedDetail)}</p>
                <p>{selectedDetail.instructors.map((instructor) => instructor.name).join(', ') || '교수 미정'}</p>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (detailSectionKey) clearSelectedSectionByKey(plan.id, detailSectionKey);
                    setDetailSectionKey(null);
                  }}
                >
                  시간표에서 빼기
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
