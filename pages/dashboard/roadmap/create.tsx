import dynamic from 'next/dynamic';
import { NextSeo } from 'next-seo';
import { dashboardLayout } from '@/components/layouts/dashboard-runtime';
import { Skeleton } from '@/components/ui/skeleton';

const CreateRoadmapFlow = dynamic(() => import('@/features/roadmap/CreateRoadmapFlowClient'), {
  ssr: false,
  loading: () => <Skeleton className="m-5 h-[calc(100%-2.5rem)]" />,
});

export default function RoadmapCreatePage() {
  return (
    <>
      <NextSeo title="로드맵 만들기" noindex />
      <CreateRoadmapFlow />
    </>
  );
}

RoadmapCreatePage.getLayout = dashboardLayout;
