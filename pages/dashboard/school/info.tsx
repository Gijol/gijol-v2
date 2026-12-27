import { dashboardLayout } from '@/components/layouts/dashboard-runtime';
import { DashboardPageShell, PageHeader } from '@/components/dashboard/page-shell';

export default function SchoolInfo() {
  return (
    <DashboardPageShell>
      <PageHeader title="학교 유용한 정보" description="아직 준비 중이에요." />
    </DashboardPageShell>
  );
}

SchoolInfo.getLayout = dashboardLayout;
