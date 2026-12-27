import { NextSeo } from 'next-seo';
import { dashboardLayout } from '@/components/layouts/dashboard-runtime';
import { DashboardPageShell, PageHeader } from '@/components/dashboard/page-shell';

export default function SchoolMainPage() {
  return (
    <DashboardPageShell>
      <NextSeo title="학교 정보" noindex />
      <PageHeader title="학교 정보" description="아직 준비 중이에요." />
    </DashboardPageShell>
  );
}

SchoolMainPage.getLayout = dashboardLayout;
