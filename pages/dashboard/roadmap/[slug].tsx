import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { NextSeo } from 'next-seo';
import { ArrowLeft } from 'lucide-react';
import { dashboardLayout } from '@/components/layouts/dashboard-runtime';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { CourseDetailSheet } from '@/features/course-catalog/components/course-detail-sheet';
import { getRoadmapData } from '@/features/roadmap/fetcher';
import { findRoadmapGroup } from '@/features/roadmap/presets';
import { RoadmapProvider, useRoadmapContext } from '@/features/roadmap/RoadmapContext';
import { RoadmapList } from '@/features/roadmap/RoadmapList';
import type { RoadmapData } from '@/features/roadmap/types';
import { useMediaQuery } from '@/lib/hooks/useMediaQuery';

const loading = () => <Skeleton className="m-5 h-[calc(100%-2.5rem)]" />;
const RoadmapFlow = dynamic(() => import('@/features/roadmap/RoadmapFlowClient'), { ssr: false, loading });

function Detail() {
  const { selectedCourse, sheetOpen, setSheetOpen } = useRoadmapContext();
  return <CourseDetailSheet course={selectedCourse?.catalog ?? null} open={sheetOpen} onOpenChange={setSheetOpen} />;
}

export default function RoadmapPresetPage() {
  const router = useRouter();
  const slug = typeof router.query.slug === 'string' ? router.query.slug : '';
  const group = findRoadmapGroup(slug);
  const track = group?.tracks.find((item) => item.slug === slug);
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [data, setData] = useState<RoadmapData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!slug) return;
    let current = true;
    setData(null);
    setFailed(false);
    getRoadmapData(slug)
      .then((next) => current && setData(next))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [slug, attempt]);

  return (
    <RoadmapProvider>
      <NextSeo title={track ? `${group!.name} ${track.name} 로드맵` : '로드맵'} noindex />
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-center gap-2 px-3 py-2 md:px-5 md:py-3">
          <Button variant="ghost" size="icon" aria-label="로드맵 목록으로" asChild>
            <Link href="/dashboard/roadmap">
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
          <h1 className="min-w-0 truncate font-bold md:text-lg">{group?.name ?? '로드맵'}</h1>
          {group && group.tracks.length > 1 ? (
            <NativeSelect
              aria-label="분야"
              className="w-32 shrink-0 md:w-44"
              value={slug}
              onChange={(event) => void router.replace(`/dashboard/roadmap/${event.target.value}`)}
            >
              {group.tracks.map((item) => (
                <option key={item.slug} value={item.slug}>
                  {item.name}
                </option>
              ))}
            </NativeSelect>
          ) : (
            <span className="text-muted-foreground shrink-0">{track?.name}</span>
          )}
        </header>
        <div className="border-border min-h-0 flex-1 border-t">
          {failed ? (
            <div role="alert" className="flex h-full flex-col items-center justify-center gap-4">
              <p>로드맵을 불러오지 못했어요.</p>
              <Button variant="outline" onClick={() => setAttempt((count) => count + 1)}>
                다시 불러오기
              </Button>
            </div>
          ) : !data ? (
            loading()
          ) : slug === 'BIOSCIENCE_RESEARCH' ? (
            <div className="relative h-full">
              <Image
                src="/images/BIOSCIENCE_RESEARCH_DIAGRAM.png"
                alt="생명과학과 연구분야별 이수체계"
                fill
                className="object-contain"
                priority
              />
            </div>
          ) : isDesktop ? (
            <RoadmapFlow key={slug} roadmapData={data} />
          ) : (
            <RoadmapList nodes={data.nodes} />
          )}
        </div>
      </div>
      <Detail />
    </RoadmapProvider>
  );
}

RoadmapPresetPage.getLayout = dashboardLayout;
