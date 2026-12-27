import { useRef, useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { PenCheck } from '@components/brand/pen';
import { Button } from '@components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@components/ui/tabs';
import type { CatalogNeedsContextSummary } from '@features/graduation/domain/types';
import type { AreaPlan, PlanSlot } from '@features/graduation/plan/plan';
import type { FineGrainedRequirement } from '@lib/types/grad-requirements';
import { cn } from '@/lib/utils';
import { RequirementChecklist } from './requirement-checklist';

type ListedCourse = { courseCode: string; courseName: string; credit: number; year?: number; semester?: string };

export interface Requirement {
  domain: string;
  required: number;
  earned: number;
  satisfied: boolean;
  messages: string[];
  courses: ListedCourse[];
  hasNeedsReview?: boolean;
  appliedRequirements?: FineGrainedRequirement[];
  catalogNeedsContext?: CatalogNeedsContextSummary[];
  excludedCourses?: Array<ListedCourse & { reason: string }>;
  remaining?: AreaPlan;
  /** 학점으로 세지 않는 영역의 현황 */
  amount?: string;
}

const creditText = ({ amount, earned, required }: Requirement) =>
  amount ?? (required > 0 ? `${earned} / ${required}학점` : `${earned}학점`);

const ALL_PICKED = '다 골랐어요';

/** 계획이 있으면 아직 고르지 않은 몫을, 없으면 판정 결과를 그대로 적는다. */
function remainText(req: Requirement): string {
  const { remaining } = req;
  if (remaining && remaining.credits > 0) return `${remaining.credits}학점 남음`;
  if (remaining && remaining.openSlots > 0) return `${remaining.openSlots}번 남음`;
  if (remaining) return req.hasNeedsReview ? '확인 필요' : ALL_PICKED;
  if (req.required > req.earned) return `${Math.round((req.required - req.earned) * 10) / 10}학점 남음`;
  return req.hasNeedsReview ? '확인 필요' : '요건 남음';
}

/** 총학점을 맞추려고 더 듣는 학점은 영역 판정이 충족이어도 부족한 몫이다. */
const isShort = (req: Requirement) => !req.satisfied || Boolean(req.remaining);

const termText = ({ year, semester }: ListedCourse) =>
  year ? `${year}-${String(semester ?? '').replace('학기', '')}` : '';

function CourseRows({ courses }: { courses: Array<ListedCourse & { reason?: string }> }) {
  return (
    <ul className="divide-border border-border divide-y border-y">
      {courses.map((course, index) => (
        <li key={`${course.courseCode}-${index}`} className="py-2.5">
          <div className="flex items-baseline gap-3">
            <span className="min-w-0 flex-1">{course.courseName}</span>
            <span className="text-muted-foreground shrink-0 text-sm">{termText(course)}</span>
            <span className="w-14 shrink-0 text-right text-sm">{course.credit}학점</span>
          </div>
          {course.reason && <p className="text-muted-foreground mt-0.5 text-sm">{course.reason}</p>}
        </li>
      ))}
    </ul>
  );
}

function RequirementSheet({
  requirement: req,
  children,
  onResolveNeedsReview,
  onPick,
}: {
  requirement: Requirement;
  children: ReactNode;
  onResolveNeedsReview?: () => void;
  onPick?: (slot: PlanSlot) => void;
}) {
  const picking = useRef(false);
  const slot = onPick && req.remaining?.firstOpenSlot;
  return (
    <Sheet onOpenChange={(open) => open && (picking.current = false)}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent
        className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-xl"
        // 과목 고르기로 넘어갈 때는 새로 열린 곳이 키보드 위치를 가져간다.
        onCloseAutoFocus={(event) => picking.current && event.preventDefault()}
      >
        <SheetHeader className="mb-4">
          <SheetTitle>{req.domain}</SheetTitle>
          <SheetDescription>{creditText(req)}</SheetDescription>
        </SheetHeader>
        {slot && (
          <SheetClose asChild>
            <Button
              className="mb-6 w-full"
              onClick={() => {
                picking.current = true;
                onPick(slot);
              }}
            >
              과목 고르기
            </Button>
          </SheetClose>
        )}
        <RequirementChecklist
          requirements={req.appliedRequirements}
          needsContext={req.catalogNeedsContext}
          messages={req.messages}
          courseCount={req.courses.length}
          onResolveNeedsReview={req.hasNeedsReview ? onResolveNeedsReview : undefined}
        />
        {req.excludedCourses && req.excludedCourses.length > 0 && (
          <section className="mb-8">
            <h3 className="mb-2 font-bold">인정되지 않은 과목</h3>
            <CourseRows courses={req.excludedCourses} />
          </section>
        )}
        {req.courses.length > 0 && (
          <section>
            <h3 className="mb-2 font-bold">들은 과목</h3>
            <CourseRows courses={req.courses} />
          </section>
        )}
      </SheetContent>
    </Sheet>
  );
}

function AreaRows({
  requirements,
  showMissing,
  onResolveNeedsReview,
  onPick,
}: {
  requirements: Requirement[];
  /** 무엇을 더 들어야 하는지 적는다. 전체 현황에서는 숫자만 본다. */
  showMissing: boolean;
  onResolveNeedsReview?: () => void;
  onPick?: (slot: PlanSlot) => void;
}) {
  // 부족한 영역이 먼저 보이게 한다. 과목을 골라도 자리는 바뀌지 않는다.
  const ordered = [...requirements].sort((a, b) => Number(isShort(b)) - Number(isShort(a)));
  return (
    <ul className="border-border grid border-t sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3">
      {ordered.map((req) => {
        const short = isShort(req);
        const { planned = 0, details = [] } = req.remaining ?? {};
        return (
          <li key={req.domain} className="border-border border-b">
            <RequirementSheet requirement={req} onResolveNeedsReview={onResolveNeedsReview} onPick={onPick}>
              <button
                type="button"
                className="hover:bg-muted flex min-h-16 w-full touch-manipulation items-center gap-3 px-2 py-3 text-left transition-colors duration-100 active:bg-slate-100"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{req.domain}</span>
                  <span className="text-muted-foreground block text-sm leading-snug">
                    {showMissing && details.length > 0
                      ? details.join(', ')
                      : creditText(req) + (planned > 0 ? `, 담은 과목 ${planned}학점` : '')}
                  </span>
                </span>
                {short ? (
                  <strong
                    className={cn('shrink-0 text-sm', remainText(req) === ALL_PICKED ? 'text-primary' : 'pen-mark')}
                  >
                    {remainText(req)}
                  </strong>
                ) : (
                  req.required > 0 && <PenCheck label="충족" />
                )}
                <ChevronRight aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
              </button>
            </RequirementSheet>
          </li>
        );
      })}
    </ul>
  );
}

/** 전체 현황은 영역마다 얼마나 채웠는지, 부족한 영역은 무엇을 더 들어야 하는지 보여준다. */
export function RequirementsList({
  requirements,
  className,
  onResolveNeedsReview,
  onPick,
}: {
  requirements: Requirement[];
  className?: string;
  onResolveNeedsReview?: () => void;
  onPick?: (slot: PlanSlot) => void;
}) {
  const [tab, setTab] = useState('all');
  const short = requirements.filter(isShort);
  const shared = { onResolveNeedsReview, onPick };
  return (
    <section className={className} aria-labelledby="requirements-title">
      <Tabs value={short.length > 0 ? tab : 'all'} onValueChange={setTab}>
        <div className="mb-3 flex min-h-12 flex-wrap items-center justify-between gap-3">
          <h2 id="requirements-title" className="text-lg font-bold">
            졸업 요건
          </h2>
          {short.length > 0 && (
            <TabsList aria-label="볼 영역">
              <TabsTrigger value="all">전체 현황</TabsTrigger>
              <TabsTrigger value="short">부족한 영역 {short.length}</TabsTrigger>
            </TabsList>
          )}
        </div>
        <TabsContent value="all" className="mt-0">
          <AreaRows requirements={requirements} showMissing={false} {...shared} />
        </TabsContent>
        <TabsContent value="short" className="mt-0">
          <AreaRows requirements={short} showMissing {...shared} />
        </TabsContent>
      </Tabs>
    </section>
  );
}
