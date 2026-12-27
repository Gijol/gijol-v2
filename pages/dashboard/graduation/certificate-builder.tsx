import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { NextSeo } from 'next-seo';
import { Download } from 'lucide-react';

import { DashboardPageShell, PageHeader, StickyActions } from '@/components/dashboard/page-shell';
import { graduationLayout } from '@/components/layouts/graduation-runtime';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { CreditTable } from '@/features/certificate/components/credit-table';
import type { OverseasCredit } from '@/features/certificate/official-form';
import { findIssues, rowsFor, sumByRow, sumCredits, type CertificateAllocation } from '@/features/certificate/rows';
import { useCertificateStore } from '@/features/certificate/store';
import { MAJOR_OPTIONS, MINOR_OPTIONS } from '@/lib/const/major-minor-options';
import { useEnsureOutcome } from '@hooks/useEnsureOutcome';
import { useGraduationStore } from '@/lib/stores/useGraduationStore';

const labelOf = (options: { value: string; label: string }[], code: string) =>
  options.find((option) => option.value === code)?.label ?? code;

CertificateBuilderPage.getLayout = graduationLayout;

export default function CertificateBuilderPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // 예전 6단계 작성기가 남긴 이름과 연락처를 지운다.
    localStorage.removeItem('certificate-storage-v2');
    setReady(true);
  }, []);

  const { parsed, gradStatus, outcomeRegenerationError, regenerateOutcome } = useGraduationStore();
  useEnsureOutcome();
  const allocation = gradStatus?.certificateAllocation;

  return (
    <DashboardPageShell>
      <NextSeo title="이수요건 확인서" description="졸업 이수요건 확인서를 성적표로 채웁니다" noindex />
      {!ready ? (
        <Loading />
      ) : !parsed ? (
        <>
          <PageHeader title="졸업 이수요건 확인서" description="성적표를 올리면 공식 양식에 과목을 나눠 채워 드려요." />
          <Button asChild size="lg">
            <Link href="/dashboard/graduation/upload">성적표 올리기</Link>
          </Button>
          <p className="mt-4 text-sm leading-6 text-slate-600">
            직접 적고 싶다면{' '}
            <a
              href="/templates/graduation_form_2026.xlsx"
              download
              className="text-blue-700 underline underline-offset-4"
            >
              빈 양식(2026년 7월 배포본)
            </a>
            을 받으세요.
          </p>
        </>
      ) : allocation ? (
        <Builder allocation={allocation} studentId={parsed.studentId ?? ''} />
      ) : outcomeRegenerationError ? (
        <div role="alert">
          <PageHeader title="졸업 이수요건 확인서" />
          <p className="text-sm text-red-800">과목을 나누지 못했어요. 네트워크 연결을 확인하고 다시 시도해 주세요.</p>
          <Button type="button" variant="outline" className="mt-4" onClick={() => void regenerateOutcome()}>
            다시 시도
          </Button>
        </div>
      ) : (
        <Loading />
      )}
    </DashboardPageShell>
  );
}

function Loading() {
  return (
    <div role="status" aria-label="확인서를 채우는 중">
      <PageHeader title="졸업 이수요건 확인서" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="mt-8 h-96 w-full rounded-xl" />
    </div>
  );
}

function Builder({ allocation, studentId }: { allocation: CertificateAllocation[]; studentId: string }) {
  const {
    userMajor,
    userMinors,
    doubleMajors,
    advancedMajor,
    entryYear: storedYear,
    gradStatus,
  } = useGraduationStore();
  const store = useCertificateStore();
  const { profile, overrides, plannedThesis, setProfile, update, moveCourse } = store;
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);

  const entryYear = storedYear ?? (Number(studentId.slice(0, 4)) || 2020);
  const majorName = labelOf(MAJOR_OPTIONS, userMajor);
  const minors = userMinors.slice(0, 3).map((code) => labelOf(MINOR_OPTIONS, code));
  const doubles = doubleMajors.slice(0, 2).map((code) => labelOf(MAJOR_OPTIONS, code));
  const rows = useMemo(
    () => rowsFor({ entryYear, minors: minors.length, doubleMajors: doubles.length }),
    [entryYear, minors.length, doubles.length],
  );

  const hasThesis2 = allocation.some((item) => /9103$/.test(item.courseCode));
  const planned = plannedThesis && !hasThesis2;
  const allocations = useMemo(() => {
    const visible = new Set(rows.map((row) => row.key));
    const moved = allocation.map((item) => {
      const target = overrides[item.id];
      return target && visible.has(target) ? { ...item, row: target } : item;
    });
    if (!planned) return moved;
    const { graduationYear, graduationMonth } = profile;
    return [
      ...moved,
      {
        id: 'planned-thesis',
        courseCode: `${userMajor}9103`,
        courseName: '학사논문연구 II',
        // 8월 졸업은 그해 1학기, 2월 졸업은 전해 2학기에 듣는다.
        year: graduationMonth === 8 ? graduationYear : graduationYear - 1,
        semester: graduationMonth === 8 ? '1' : '2',
        amount: 3,
        inProgress: true,
        row: 'thesis' as const,
      },
    ];
  }, [allocation, overrides, planned, profile, rows, userMajor]);

  const sums = useMemo(() => sumByRow(allocations), [allocations]);
  const issues = useMemo(() => {
    // 줄별 학점만으로는 필수과목과 부전공·복수전공 충족을 알 수 없어 졸업요건 판정을 함께 보여준다.
    const unmet = (gradStatus?.fineGrainedRequirements ?? []).filter(
      (r) => r.importance === 'must' && r.status === 'unsatisfied',
    );
    const programs = Array.from(new Set(unmet.flatMap((r) => (r.program ? [r.program.label] : []))));
    return [
      ...findIssues(sums, { entryYear, major: userMajor, advancedMajor }),
      ...(unmet.some((r) => r.id.startsWith('major-mandatory-rule-'))
        ? [{ row: 'majorRequired' as const, message: '전공 필수과목을 아직 다 듣지 않았어요.' }]
        : []),
      ...programs.map((name) => ({ message: `${name} 요건을 아직 채우지 못했어요.` })),
    ];
  }, [sums, entryYear, userMajor, advancedMajor, gradStatus]);
  const total = sumCredits(sums);
  const programNames = Object.fromEntries([
    ...minors.map((name, i) => [`minor${i + 1}`, `부전공 ${name}`]),
    ...doubles.map((name, i) => [`double${i + 1}`, `복수전공 ${name}`]),
  ]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const { buildOfficialForm, officialFormName, OFFICIAL_FORM_PATH } =
        await import('@/features/certificate/official-form');
      const response = await fetch(OFFICIAL_FORM_PATH);
      if (!response.ok) throw new Error('template');
      const bytes = await buildOfficialForm(await response.arrayBuffer(), {
        ...profile,
        affiliation: profile.affiliation || majorName,
        entryYear,
        studentNumber: studentId,
        minors,
        doubleMajors: doubles,
        advancedMajor: advancedMajor ? majorName : '',
        sums,
        summerSession: store.summerSession,
        studyAbroad: store.studyAbroad,
      });
      const url = URL.createObjectURL(
        new Blob([bytes as unknown as BlobPart], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = officialFormName(profile);
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast({
        title: '엑셀 파일을 만들지 못했어요',
        description: '입력한 내용은 그대로 있어요. 다시 눌러 주세요.',
        variant: 'destructive',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="졸업 이수요건 확인서"
        description="2026년 7월 양식이에요. 줄을 누르면 과목을 다른 칸으로 옮길 수 있어요."
      />

      <div className="space-y-12">
        <section aria-labelledby="applicant">
          <h2 id="applicant" className="text-lg font-bold text-slate-950">
            신청자 정보
          </h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="graduation-term">졸업 시기</Label>
              <NativeSelect
                id="graduation-term"
                value={`${profile.graduationYear}-${profile.graduationMonth}`}
                onChange={(event) => {
                  const [year, month] = event.target.value.split('-').map(Number);
                  setProfile({ graduationYear: year, graduationMonth: month as 2 | 8 });
                }}
              >
                {[0, 1, 2, 3]
                  .map((offset) => new Date().getFullYear() + offset)
                  .flatMap((year) => [`${year}-2`, `${year}-8`])
                  .map((value) => (
                    <option key={value} value={value}>
                      {value.replace('-', '년 ')}월
                    </option>
                  ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="affiliation">소속</Label>
              <Input
                id="affiliation"
                value={profile.affiliation || majorName}
                onChange={(event) => setProfile({ affiliation: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">성명</Label>
              <Input
                id="name"
                autoComplete="name"
                value={profile.name}
                onChange={(event) => setProfile({ name: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact">연락처</Label>
              <Input
                id="contact"
                type="tel"
                autoComplete="tel"
                value={profile.contact}
                onChange={(event) => setProfile({ contact: event.target.value })}
              />
            </div>
            <p className="text-muted-foreground text-sm sm:col-span-2 lg:col-span-4">
              {[
                `학번 ${studentId}`,
                minors.length > 0 && `부전공 ${minors.join(', ')}`,
                doubles.length > 0 && `복수전공 ${doubles.join(', ')}`,
                advancedMajor && '심화전공',
              ]
                .filter(Boolean)
                .join(', ')}{' '}
              <Link href="/dashboard/graduation/upload" className="text-blue-700 underline underline-offset-4">
                고치기
              </Link>
            </p>
          </div>
        </section>

        <section aria-labelledby="credits">
          <h2 id="credits" className="text-lg font-bold text-slate-950">
            이수학점
          </h2>
          {!hasThesis2 && (
            <label
              htmlFor="planned-thesis"
              className="mt-3 flex min-h-11 cursor-pointer items-center gap-2 text-sm text-slate-800"
            >
              <Checkbox
                id="planned-thesis"
                checked={plannedThesis}
                onCheckedChange={(checked) => update({ plannedThesis: checked === true })}
              />
              졸업하는 학기에 학사논문연구 II를 들어요
            </label>
          )}
          <div className="mt-3">
            <CreditTable
              rows={rows}
              allocations={allocations}
              sums={sums}
              issues={issues}
              overrides={overrides}
              programNames={programNames}
              entryYear={entryYear}
              onMove={moveCourse}
            />
          </div>
        </section>

        <details className="group">
          <summary className="cursor-pointer py-2 text-lg font-bold text-slate-950 pointer-fine:py-0">
            해외대학에서 인정받은 학점
          </summary>
          <p className="mt-2 max-w-[65ch] text-sm leading-6 text-slate-600">
            양식 아래쪽 문장에 들어가고 합계에는 더하지 않아요.
          </p>
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <OverseasFields
              id="summer"
              title="여름학기 파견"
              value={store.summerSession}
              onChange={(summerSession) => update({ summerSession })}
            />
            <OverseasFields
              id="sap"
              title="Study Abroad Program"
              value={store.studyAbroad}
              onChange={(studyAbroad) => update({ studyAbroad })}
            />
          </div>
        </details>
      </div>

      <p className="mt-6 max-w-[70ch] text-sm text-slate-600">
        날짜와 서명은 출력한 뒤 적고, 이수구분이 애매한 과목은 단과대학 교학팀에 확인하세요.
      </p>

      <StickyActions>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="status">
            <p>
              총 <strong>{total.total}</strong>학점
            </p>
            {issues.length > 0 && (
              <details className="text-sm">
                <summary className="-my-1 py-3 pointer-fine:my-0 pointer-fine:py-0">
                  <span className="pen-mark font-bold">확인할 항목 {issues.length}개</span>
                </summary>
                <ul className="mt-1 list-disc pl-5">
                  {issues.map((issue) => (
                    <li key={issue.message}>{issue.message}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
          <Button type="button" size="lg" className="w-full sm:w-auto" onClick={handleExport} disabled={exporting}>
            <Download aria-hidden="true" />
            {exporting ? '만드는 중…' : '엑셀로 받기'}
          </Button>
        </div>
      </StickyActions>
    </>
  );
}

function OverseasFields({
  id,
  title,
  value,
  onChange,
}: {
  id: string;
  title: string;
  value: OverseasCredit;
  onChange: (value: OverseasCredit) => void;
}) {
  const fields = [
    ['university', '파견대학'],
    ['subjects', '교과목명'],
    ['semester', '파견학기'],
  ] as const;
  return (
    <fieldset className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
      <legend className="px-1 text-sm font-bold text-slate-950">{title}</legend>
      <div className="space-y-2">
        <Label htmlFor={`${id}-credits`}>인정 학점</Label>
        <Input
          id={`${id}-credits`}
          type="number"
          min={0}
          max={30}
          value={value.credits || ''}
          onChange={(event) => onChange({ ...value, credits: Number(event.target.value) || 0 })}
        />
      </div>
      {fields.map(([key, label]) => (
        <div key={key} className="space-y-2">
          <Label htmlFor={`${id}-${key}`}>{label}</Label>
          <Input
            id={`${id}-${key}`}
            value={value[key]}
            onChange={(event) => onChange({ ...value, [key]: event.target.value })}
          />
        </div>
      ))}
    </fieldset>
  );
}
