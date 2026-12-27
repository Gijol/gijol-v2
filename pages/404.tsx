import Link from 'next/link';
import { NextSeo } from 'next-seo';
import { dashboardLayout } from '@/components/layouts/dashboard-runtime';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-start gap-6 py-10">
      <NextSeo title="없는 페이지" noindex />
      <h1 className="text-3xl font-bold">찾는 페이지가 없어요</h1>
      <Button asChild>
        <Link href="/dashboard">내 졸업으로 가기</Link>
      </Button>
    </div>
  );
}

NotFoundPage.getLayout = dashboardLayout;
