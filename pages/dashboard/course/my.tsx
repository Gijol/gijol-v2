import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { NextSeo } from 'next-seo';
import { DashboardPageShell, PageHeader } from '@/components/dashboard/page-shell';
import { dashboardLayout } from '@/components/layouts/dashboard-runtime';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import CourseMyTerms from '@/features/courses/components/course-my-terms';
import UploadEmptyState from '@/features/graduation/components/upload-empty-state';
import { useMyCourseOverview } from '@hooks/useMyCourseOverview';
import { convertGradeTo4Scale } from '@utils/status';

const CourseMyGradeChart = dynamic(() => import('@/features/courses/components/course-my-grade-chart'), {
  loading: () => <Skeleton className="h-56" />,
  ssr: false,
});

export default function My() {
  const [gradesVisible, setGradesVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { parsed, courseListWithPeriod, overallAverageGrade, majorAverageGrade } = useMyCourseOverview();
  const hasCourses = Boolean(parsed?.userTakenCourseList?.length);

  const averages = [
    ['전체', overallAverageGrade?.toFixed(2)],
    ['전공', majorAverageGrade?.toFixed(2)],
    ['4.0 환산(참고)', overallAverageGrade != null ? convertGradeTo4Scale(overallAverageGrade, 4.5) : undefined],
  ] as const;

  return (
    <DashboardPageShell>
      <NextSeo title="성적" description="학기별 성적" noindex />
      <PageHeader
        title="학기별 성적"
        actions={
          mounted &&
          hasCourses && (
            <Button variant="outline" onClick={() => setGradesVisible((visible) => !visible)}>
              {gradesVisible ? '성적 숨기기' : '성적 보기'}
            </Button>
          )
        }
      />
      {!mounted ? null : !hasCourses ? (
        <UploadEmptyState />
      ) : (
        <>
          {gradesVisible && (
            <div className="mb-8 grid items-end gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-14">
              <dl className="flex gap-8 lg:flex-col lg:gap-4">
                {averages.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-muted-foreground text-sm">{label}</dt>
                    <dd className="text-2xl font-bold">{value ?? '없음'}</dd>
                  </div>
                ))}
              </dl>
              <CourseMyGradeChart data={courseListWithPeriod} />
            </div>
          )}
          <CourseMyTerms data={courseListWithPeriod} gradesVisible={gradesVisible} />
        </>
      )}
    </DashboardPageShell>
  );
}

My.getLayout = dashboardLayout;
