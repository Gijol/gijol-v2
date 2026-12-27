import { useEffect, useState } from 'react';
import Link from 'next/link';
import { NextSeo } from 'next-seo';
import { Plus, Trash2 } from 'lucide-react';
import { DashboardPageShell, PageHeader } from '@/components/dashboard/page-shell';
import { dashboardLayout } from '@/components/layouts/dashboard-runtime';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { ROADMAP_GROUPS } from '@/features/roadmap/presets';
import { listRoadmaps, removeRoadmap, type SavedRoadmap } from '@/features/roadmap/saved-roadmaps';
import { useGraduationStore } from '@/lib/stores/useGraduationStore';

const linkStyle =
  'border-input hover:border-primary hover:bg-accent hover:text-primary inline-flex min-h-11 items-center rounded-lg border px-4 transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97]';

export default function RoadmapPage() {
  const userMajor = useGraduationStore((state) => state.userMajor);
  const [saved, setSaved] = useState<SavedRoadmap[]>([]);
  const [toDelete, setToDelete] = useState<SavedRoadmap | null>(null);
  useEffect(() => setSaved(listRoadmaps()), []);

  // 내 전공을 맨 위에 둔다.
  const groups = [...ROADMAP_GROUPS].sort((a, b) => Number(b.code === userMajor) - Number(a.code === userMajor));

  return (
    <DashboardPageShell>
      <NextSeo title="로드맵" description="학과별 수강 로드맵" noindex />
      <PageHeader
        title="로드맵"
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/roadmap/create">
              <Plus aria-hidden="true" />
              직접 만들기
            </Link>
          </Button>
        }
      />
      <dl className="border-border divide-border divide-y border-y">
        {saved.length > 0 && (
          <div className="grid gap-x-6 gap-y-3 py-5 sm:grid-cols-[13rem_minmax(0,1fr)]">
            <dt className="pt-2 font-bold">내가 만든 로드맵</dt>
            <dd className="flex flex-wrap gap-2">
              {saved.map((roadmap) => (
                <span key={roadmap.id} className="border-input inline-flex items-center rounded-lg border">
                  <Link
                    href={{ pathname: '/dashboard/roadmap/create', query: { saved: roadmap.id } }}
                    className="hover:text-primary flex min-h-11 max-w-56 items-center truncate pl-4 transition-colors"
                  >
                    {roadmap.name}
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`${roadmap.name} 삭제`}
                    onClick={() => setToDelete(roadmap)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </span>
              ))}
            </dd>
          </div>
        )}
        {groups.map((group) => (
          <div key={group.name} className="grid gap-x-6 gap-y-3 py-5 sm:grid-cols-[13rem_minmax(0,1fr)]">
            <dt className="pt-2 font-bold">{group.name}</dt>
            <dd className="flex flex-wrap gap-2">
              {group.tracks.map((track) => (
                <Link key={track.slug} href={`/dashboard/roadmap/${track.slug}`} className={linkStyle}>
                  {track.name}
                </Link>
              ))}
            </dd>
          </div>
        ))}
      </dl>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>로드맵을 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>‘{toDelete?.name}’ 로드맵은 삭제하면 되돌릴 수 없어요.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: 'destructive' })}
              onClick={() => {
                if (toDelete) removeRoadmap(toDelete.id);
                setSaved(listRoadmaps());
                setToDelete(null);
              }}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardPageShell>
  );
}

RoadmapPage.getLayout = dashboardLayout;
