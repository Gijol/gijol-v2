import React from 'react';
import { timetableLayout } from '@/components/layouts/timetable-runtime';
import { useRouter } from 'next/router';
import { NextSeo } from 'next-seo';
import { TimetablePlanEditor } from '@/features/timetable/components/TimetablePlanEditor';
import { TIMETABLE_SOURCES } from '@/features/course-catalog/timetable-sources';

export default function TimetablePlanPage() {
  const router = useRouter();
  const planId = typeof router.query.planId === 'string' ? router.query.planId : '';

  return (
    <>
      <NextSeo title="시간표 편집" noindex />
      {planId && <TimetablePlanEditor planId={planId} timetableSources={TIMETABLE_SOURCES} />}
    </>
  );
}

TimetablePlanPage.getLayout = timetableLayout;
