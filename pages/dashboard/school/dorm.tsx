import { dashboardLayout } from '@/components/layouts/dashboard-runtime';
import { DashboardPageShell, PageHeader } from '@/components/dashboard/page-shell';

export default function Dorm() {
  return (
    <DashboardPageShell>
      <PageHeader title="기숙사 정보" description="아직 준비 중이에요." />
    </DashboardPageShell>
  );
}

Dorm.getLayout = dashboardLayout;
