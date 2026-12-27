import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Button } from '@components/ui/button';
import { Progress } from '@components/ui/progress';
import { DOUBLE_MAJOR_OPTIONS, MAJOR_OPTIONS, MINOR_OPTIONS } from '@const/major-minor-options';
import { TOTAL_REQUIRED_CREDITS } from '@features/graduation/plan/plan';
import { cn } from '@/lib/utils';
import { useMyCourseOverview } from '@hooks/useMyCourseOverview';
import { useGraduationStore } from '../../lib/stores/useGraduationStore';

const names = (codes: string[], options: { value: string; label: string }[]) =>
  codes.map((code) => options.find((option) => option.value === code)?.label ?? code).join(', ');

function Cell({
  title,
  action,
  className,
  children,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn('min-w-0 px-4 py-3 sm:px-5 sm:py-4', className)}>
      <div className="flex min-h-9 items-center justify-between gap-2">
        <h2 className="text-muted-foreground text-sm">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const cellAction = '-mr-3 px-3';

/** 소속과 학번, 이수 학점, 평점. 다른 곳에서 다시 적지 않는 내 정보를 한 번에 모은다. */
export function GraduationOverview({
  totalCredits,
  inProgressCredits,
  creditsAtGraduation,
  editAcademicInfo,
}: {
  totalCredits: number;
  inProgressCredits: number;
  /** 부족한 영역까지 모두 채웠을 때의 총학점 */
  creditsAtGraduation: number;
  /** 학적 정보를 고치는 창과 그 단추 */
  editAcademicInfo: (className: string) => ReactNode;
}) {
  const { parsed, userMajor, userMinors, doubleMajors, advancedMajor } = useGraduationStore();
  const { overallAverageGrade, majorAverageGrade } = useMyCourseOverview();
  const [gradesVisible, setGradesVisible] = useState(false);

  const facts = [
    ['학번', parsed?.studentId],
    ['부전공', names(userMinors ?? [], MINOR_OPTIONS)],
    ['복수전공', names(doubleMajors ?? [], DOUBLE_MAJOR_OPTIONS)],
    ['심화전공', advancedMajor ? '선언함' : ''],
  ].filter(([, value]) => value);
  const grade = (value: number | null) => (gradesVisible ? (value?.toFixed(2) ?? '없음') : '•••');

  return (
    <div className="border-border divide-border mb-8 grid grid-cols-2 divide-x rounded-xl border md:mb-12 md:grid-cols-3">
      <Cell
        title="학적 정보"
        action={editAcademicInfo(cellAction)}
        className="max-md:border-border max-md:col-span-2 max-md:border-b"
      >
        <p className="text-lg font-bold">{names([userMajor], MAJOR_OPTIONS) || '전공을 골라 주세요'}</p>
        <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-0.5 text-sm md:flex-col">
          {facts.map(([label, value]) => (
            <div key={label} className="flex gap-2">
              <dt className="text-muted-foreground shrink-0">{label}</dt>
              <dd className="min-w-0">{value}</dd>
            </div>
          ))}
        </dl>
      </Cell>
      <Cell title="이수 학점">
        <p>
          <strong className="text-2xl">{totalCredits}</strong>
          <span className="text-muted-foreground"> / {TOTAL_REQUIRED_CREDITS}학점</span>
        </p>
        <Progress aria-label="이수 학점" value={(totalCredits / TOTAL_REQUIRED_CREDITS) * 100} className="mt-2.5" />
        {inProgressCredits > 0 && (
          <p className="text-muted-foreground mt-2 text-sm">수강 중 {inProgressCredits}학점 포함</p>
        )}
        {creditsAtGraduation > TOTAL_REQUIRED_CREDITS && (
          <p className="mt-2 text-sm">부족한 영역까지 채우면 {creditsAtGraduation}학점</p>
        )}
      </Cell>
      <Cell
        title="평점"
        action={
          <Button
            variant="link"
            size="sm"
            className={cellAction}
            aria-label={gradesVisible ? '평점 숨기기' : '평점 보기'}
            onClick={() => setGradesVisible((visible) => !visible)}
          >
            {gradesVisible ? '숨기기' : '보기'}
          </Button>
        }
      >
        <dl className="flex gap-5 sm:gap-8">
          {(
            [
              ['전체', overallAverageGrade],
              ['전공', majorAverageGrade],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dd className="text-2xl font-bold">{grade(value)}</dd>
              <dt className="text-muted-foreground text-sm">{label}</dt>
            </div>
          ))}
        </dl>
        <Link
          href="/dashboard/course/my"
          className="text-primary mt-1 inline-flex min-h-11 items-center gap-0.5 text-sm underline-offset-4 hover:underline"
        >
          학기별 성적
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </Cell>
    </div>
  );
}
