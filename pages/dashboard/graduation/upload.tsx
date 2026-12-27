import { useEffect, useRef, useState } from 'react';
import { NextSeo } from 'next-seo';
import { useRouter } from 'next/router';

import {
  AcademicProgramFields,
  EMPTY_PROGRAMS,
  toProgramPayload,
  type AcademicPrograms,
} from '@components/dashboard/academic-program-fields';
import { DashboardPageShell, PageHeader, StickyActions } from '@components/dashboard/page-shell';
import { graduationLayout } from '@/components/layouts/graduation-runtime';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@components/ui/alert-dialog';
import { Button, buttonVariants } from '@components/ui/button';
import { CourseReviewList } from '@features/graduation/components/course-review-list';
import { TranscriptDropzone, TranscriptGuide } from '@features/graduation/components/transcript-dropzone';
import { resolveMajorForEvaluation } from '@features/graduation/domain';
import type { EditableCourseRow } from '@lib/types/graduation-editable';
import type { UserStatusType } from '@lib/types/index';
import { gradStatusFetchFn, inferEntryYear, toTakenCourses } from '@utils/graduation/grad-status-helper';
import { applyEditableRowsToUserStatus, toEditableRows } from '@utils/graduation/parse-to-editable-rows';
import { clearGraduationDraft, readGraduationDraft, writeGraduationDraft } from '@/lib/stores/graduation-persistence';
import { useGraduationStore } from '@/lib/stores/useGraduationStore';
import { cn } from '@/lib/utils';

function majorOf(parsed: UserStatusType): string {
  const raw = (parsed as any).major || (parsed as any).department || undefined;
  return resolveMajorForEvaluation(raw, toTakenCourses(parsed)).code ?? '';
}

GraduationUploadPage.getLayout = graduationLayout;

export default function GraduationUploadPage() {
  const router = useRouter();
  const store = useGraduationStore();
  const { parsed, commitTranscript, reset } = store;
  const [ready, setReady] = useState(false);
  const [rows, setRows] = useState<EditableCourseRow[]>([]);
  const [programs, setPrograms] = useState<AcademicPrograms>(EMPTY_PROGRAMS);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadedRef = useRef<UserStatusType | null>(null);

  const alive = useRef(true);
  const openedHere = useRef(false);

  useEffect(() => {
    alive.current = true;
    setReady(true);
    return () => {
      alive.current = false;
    };
  }, []);

  // 저장된 성적표나 작성하던 초안을 한 번만 불러온다. 이후의 수정은 이 화면이 들고 있는다.
  useEffect(() => {
    if (!ready) return;
    const source = readGraduationDraft() ?? parsed;
    if (!source || loadedRef.current) return;
    loadedRef.current = source;
    setRows(toEditableRows(source));
    setPrograms({
      entryYear: store.entryYear ?? inferEntryYear(source) ?? 2020,
      major: store.userMajor || majorOf(source),
      minors: store.userMinors ?? [],
      doubleMajors: store.doubleMajors ?? [],
      advancedMajor: store.advancedMajor ?? false,
      terms: store.minorDeclarationTerms ?? {},
    });
    if (!parsed)
      commitTranscript({
        parsed: source,
        outcome: null,
        userMajor: majorOf(source),
        entryYear: inferEntryYear(source) ?? undefined,
      });
  }, [ready, parsed, store, commitTranscript]);

  // ‘성적표 바꾸기’로 들어오면 예전 과목이 아니라 파일 올리는 곳을 먼저 보여준다. 주소에 두어 뒤로 가기가 된다.
  const here = '/dashboard/graduation/upload';
  const replacing = router.query.new === '1';
  const closeReplacing = () => {
    if (!replacing) return;
    // 이 화면에서 연 것이면 되돌아간다. 같은 주소가 두 번 쌓이면 뒤로 가기가 한 번 헛돈다.
    if (openedHere.current) router.back();
    else void router.replace(here, undefined, { shallow: true });
    openedHere.current = false;
  };

  const handleParsed = (next: UserStatusType) => {
    // 같은 학생이 새 성적표를 올리면 골라 둔 부전공과 선언 학기를 유지한다.
    const sameStudent = loadedRef.current?.studentId === next.studentId;
    const context: AcademicPrograms = {
      ...(sameStudent ? programs : EMPTY_PROGRAMS),
      entryYear: inferEntryYear(next) ?? programs.entryYear,
      major: (sameStudent && programs.major) || majorOf(next),
    };
    loadedRef.current = next;
    setRows(toEditableRows(next));
    setPrograms(context);
    commitTranscript({
      parsed: next,
      outcome: null,
      userMajor: context.major,
      entryYear: context.entryYear,
      ...toProgramPayload(context),
    });
    writeGraduationDraft(next);
    closeReplacing();
    setError(null);
  };

  const changeRows = (update: (rows: EditableCourseRow[]) => EditableCourseRow[]) => {
    const next = update(rows);
    setRows(next);
    if (loadedRef.current) writeGraduationDraft(applyEditableRowsToUserStatus(loadedRef.current, next));
  };

  const handleReset = () => {
    loadedRef.current = null;
    setRows([]);
    setPrograms(EMPTY_PROGRAMS);
    closeReplacing();
    setError(null);
    reset();
    clearGraduationDraft();
  };

  const handleSubmit = async () => {
    if (!loadedRef.current) return;
    setSaving(true);
    setError(null);
    try {
      const updated = applyEditableRowsToUserStatus(loadedRef.current, rows);
      const context = { entryYear: programs.entryYear, userMajor: programs.major, ...toProgramPayload(programs) };
      const outcome = await gradStatusFetchFn({ takenCourses: toTakenCourses(updated), ...context });
      commitTranscript({ parsed: updated, outcome, ...context });
      writeGraduationDraft(updated);
      if (alive.current) await router.push('/dashboard');
    } catch {
      setError('졸업요건을 계산하지 못했어요. 입력한 내용은 저장돼 있으니 잠시 후 다시 눌러 주세요.');
    } finally {
      setSaving(false);
    }
  };

  const seo = <NextSeo title="성적표 올리기" description="성적표를 업로드하여 졸업요건을 분석하세요" noindex />;
  // 저장된 과목을 불러오기 전에는 빈 확인 화면을 보여주지 않는다.
  if (!ready || !router.isReady || (parsed && !loadedRef.current))
    return (
      <DashboardPageShell>
        {seo}
        <PageHeader title="성적표 올리기" />
      </DashboardPageShell>
    );

  if (!parsed && rows.length === 0)
    return (
      <DashboardPageShell>
        {seo}
        <PageHeader title="성적표 올리기" />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <TranscriptDropzone onParsed={handleParsed} />
          <TranscriptGuide />
        </div>
      </DashboardPageShell>
    );

  if (replacing)
    return (
      <DashboardPageShell>
        {seo}
        <PageHeader
          title="성적표 바꾸기"
          actions={
            <Button type="button" variant="outline" onClick={closeReplacing}>
              지금 성적표 보기
            </Button>
          }
        />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <TranscriptDropzone onParsed={handleParsed} />
          <TranscriptGuide />
        </div>
      </DashboardPageShell>
    );

  const badYear = programs.entryYear < 2018;
  const blocked =
    rows.length === 0
      ? '과목을 하나 이상 넣어 주세요.'
      : badYear
        ? '입학년도를 확인해 주세요.'
        : !programs.major
          ? '주전공을 골라 주세요.'
          : null;

  return (
    <DashboardPageShell>
      {seo}
      <PageHeader
        title="성적표 확인"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                openedHere.current = true;
                void router.push(`${here}?new=1`, undefined, { shallow: true });
              }}
            >
              다른 파일 올리기
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="link"
                  className="text-destructive hover:text-destructive hover:bg-red-50"
                >
                  모두 지우기
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>성적표를 모두 지울까요?</AlertDialogTitle>
                  <AlertDialogDescription>
                    이 브라우저에 저장된 수강 과목과 학적 정보가 사라져요. 되돌릴 수 없어요.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>취소</AlertDialogCancel>
                  <AlertDialogAction className={buttonVariants({ variant: 'destructive' })} onClick={handleReset}>
                    모두 지우기
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        }
      />

      <div className="space-y-12">
        <section aria-labelledby="academic-info">
          <h2 id="academic-info" className="mb-4 text-lg font-bold">
            학적 정보
          </h2>
          <div>
            <AcademicProgramFields value={programs} onChange={setPrograms} idPrefix="upload" />
          </div>
        </section>

        <CourseReviewList
          rows={rows}
          onChangeRow={(id, patch) => changeRows((all) => all.map((r) => (r.id === id ? { ...r, ...patch } : r)))}
          onAddRow={(row) => changeRows((all) => [...all, { id: crypto.randomUUID(), ...row }])}
          onRemoveRow={(id) => changeRows((all) => all.filter((r) => r.id !== id))}
        />
      </div>

      <StickyActions>
        <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-2">
          {(error || blocked) && (
            <p role={error ? 'alert' : undefined} className={cn('text-sm', (error || badYear) && 'text-destructive')}>
              <span className={error || badYear ? undefined : 'pen-mark'}>{error ?? blocked}</span>
            </p>
          )}
          <Button
            type="button"
            size="lg"
            className="w-full sm:w-auto"
            onClick={handleSubmit}
            disabled={saving || blocked !== null}
          >
            {saving ? '계산하는 중…' : '졸업요건 확인하기'}
          </Button>
        </div>
      </StickyActions>
    </DashboardPageShell>
  );
}
