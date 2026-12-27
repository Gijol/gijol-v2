import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Button } from '@components/ui/button';
import { Input } from '@components/ui/input';
import { Label } from '@components/ui/label';
import { NativeSelect } from '@components/ui/native-select';
import type { EditableCourseRow } from '@lib/types/graduation-editable';
import { cn } from '@/lib/utils';
import { SEMESTER_NAMES, normalizeSemester, semesterOrder } from '@utils/course/semester';
import { RECOGNITION_AREAS } from '../domain/credit-recognition';
import { CreditRecognitionSelect } from './credit-recognition-select';

type CourseDraft = Omit<EditableCourseRow, 'id'>;

const EMPTY: CourseDraft = {
  year: '',
  semester: '1학기',
  courseType: '기타',
  courseCode: '',
  courseName: '',
  credit: '',
  grade: '',
};

const hasGrade = (row: CourseDraft) => Boolean(row.grade?.trim());
const recognitionLabel = (row: CourseDraft) => {
  const recognition = row.creditRecognition;
  if (!recognition) return null;
  if (recognition.status === 'pending') return '타대 인정 확인 중';
  return `타대 인정: ${RECOGNITION_AREAS.find((a) => a.value === recognition.category)?.label ?? '자유선택'}`;
};

export function CourseReviewList({
  rows,
  onChangeRow,
  onAddRow,
  onRemoveRow,
}: {
  rows: EditableCourseRow[];
  onChangeRow: (id: string, patch: Partial<EditableCourseRow>) => void;
  onAddRow: (row: CourseDraft) => void;
  onRemoveRow: (id: string) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [ungradedOnly, setUngradedOnly] = useState(false);
  const ungraded = rows.filter((row) => !hasGrade(row)).length;

  const terms = useMemo(() => {
    const groups = new Map<string, { label: string; order: number; rows: EditableCourseRow[] }>();
    rows
      .filter((row) => !ungradedOnly || !hasGrade(row))
      .forEach((row) => {
        const semester = normalizeSemester(row.semester);
        const key = `${row.year}-${semester}`;
        const group = groups.get(key) ?? {
          label: `${row.year || '연도 없음'}${row.year ? '년' : ''} ${semester}`,
          order: (Number(row.year) || 9999) * 10 + semesterOrder(semester),
          rows: [],
        };
        group.rows.push(row);
        groups.set(key, group);
      });
    return Array.from(groups.values()).sort((a, b) => a.order - b.order);
  }, [rows, ungradedOnly]);

  return (
    <section aria-labelledby="course-review">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="course-review" className="text-lg font-bold text-slate-950">
          수강 과목
        </h2>
        <div className="flex flex-wrap gap-2">
          {ungraded > 0 && (
            <Button
              type="button"
              variant="outline"
              aria-pressed={ungradedOnly}
              onClick={() => setUngradedOnly((value) => !value)}
              className={cn(ungradedOnly && 'border-blue-700 bg-blue-50 text-blue-800')}
            >
              수강 중 {ungraded}개
            </Button>
          )}
          <Button type="button" variant="outline" onClick={() => setEditing('new')}>
            <Plus aria-hidden="true" /> 과목 추가
          </Button>
        </div>
      </div>
      <p className="mt-1 max-w-[65ch] text-sm leading-6 text-slate-600">
        타대 학점은 과목을 눌러 인정받은 영역을 골라 주세요.
      </p>

      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {editing === 'new' && (
          <CourseForm
            initial={EMPTY}
            submitLabel="추가"
            onCancel={() => setEditing(null)}
            onSubmit={(draft) => {
              onAddRow(draft);
              setEditing(null);
            }}
          />
        )}
        {terms.length === 0 && <p className="px-4 py-10 text-center text-sm text-slate-600">표시할 과목이 없어요.</p>}
        {terms.map((term) => (
          <div key={term.label}>
            <h3 className="flex justify-between border-y border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-800">
              {term.label}
              <span className="font-normal text-slate-600 tabular-nums">
                {term.rows.length}과목, {term.rows.reduce((sum, row) => sum + (Number(row.credit) || 0), 0)}학점
              </span>
            </h3>
            <ul className="divide-y divide-slate-100">
              {term.rows.map((row) =>
                editing === row.id ? (
                  <li key={row.id}>
                    <CourseForm
                      initial={row}
                      submitLabel="저장"
                      onCancel={() => setEditing(null)}
                      onSubmit={(draft) => {
                        onChangeRow(row.id, draft);
                        setEditing(null);
                      }}
                      onRemove={() => {
                        onRemoveRow(row.id);
                        setEditing(null);
                      }}
                    />
                  </li>
                ) : (
                  <li key={row.id}>
                    <button
                      type="button"
                      onClick={() => setEditing(row.id)}
                      aria-label={`${row.courseName || row.courseCode} 수정`}
                      className="group grid min-h-12 w-full cursor-pointer grid-cols-[minmax(0,1fr)_3.5rem_4.5rem_1rem] items-center gap-3 px-4 py-2 text-left text-sm transition-colors hover:bg-slate-50 focus-visible:bg-blue-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-700 sm:grid-cols-[5.5rem_minmax(0,1fr)_3.5rem_4.5rem_1rem]"
                    >
                      <span className="hidden text-slate-600 tabular-nums sm:block">
                        {row.courseCode || '코드 없음'}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-slate-950">{row.courseName || '과목명 없음'}</span>
                        <span className="block text-xs text-slate-600 sm:hidden">{row.courseCode}</span>
                        {recognitionLabel(row) && (
                          <span className="block text-xs text-blue-800">{recognitionLabel(row)}</span>
                        )}
                      </span>
                      <span className="text-right text-slate-700 tabular-nums">{row.credit || 0}학점</span>
                      <span className={cn('text-right', hasGrade(row) ? 'text-slate-950' : 'text-muted-foreground')}>
                        {row.grade?.trim() || '수강 중'}
                      </span>
                      <Pencil
                        aria-hidden="true"
                        className="size-3.5 text-slate-400 transition-colors group-hover:text-blue-700"
                      />
                    </button>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function CourseForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  onRemove,
}: {
  initial: CourseDraft;
  submitLabel: string;
  onSubmit: (draft: CourseDraft) => void;
  onCancel: () => void;
  onRemove?: () => void;
}) {
  const [draft, setDraft] = useState<CourseDraft>(() => {
    const { year, courseType, courseCode, courseName, credit, grade, creditRecognition } = initial;
    const semester = normalizeSemester(initial.semester);
    return {
      year,
      semester,
      courseType,
      courseCode,
      courseName,
      // 성적표에서 온 무학점 과목은 학점이 빈 값으로 들어온다. 새 과목만 비워 두고 입력을 받는다.
      credit: credit === '' && onRemove ? 0 : credit,
      grade: grade ?? '',
      creditRecognition,
    };
  });
  const patch = (next: Partial<CourseDraft>) => setDraft((current) => ({ ...current, ...next }));
  const number = (value: string) => (value === '' ? '' : Number(value));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({
      ...draft,
      courseCode: draft.courseCode.trim().toUpperCase(),
      courseName: draft.courseName.trim(),
      grade: draft.grade?.trim().toUpperCase() ?? '',
    });
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-4 bg-blue-50/60 p-4 sm:grid-cols-6">
      <Field label="과목명" className="col-span-2 sm:col-span-4">
        {(id) => (
          <Input
            id={id}
            required
            autoFocus
            value={draft.courseName}
            onChange={(e) => patch({ courseName: e.target.value })}
          />
        )}
      </Field>
      <Field label="과목코드" className="sm:col-span-2">
        {(id) => (
          <Input
            id={id}
            required={!draft.creditRecognition}
            value={draft.courseCode}
            onChange={(e) => patch({ courseCode: e.target.value })}
          />
        )}
      </Field>
      <Field label="연도">
        {(id) => (
          <Input
            id={id}
            type="number"
            required
            min={2000}
            max={2100}
            className="tabular-nums"
            value={draft.year}
            onChange={(e) => patch({ year: number(e.target.value) })}
          />
        )}
      </Field>
      <Field label="학기">
        {(id) => (
          <NativeSelect id={id} required value={draft.semester} onChange={(e) => patch({ semester: e.target.value })}>
            {/* 성적표에서 학기를 읽지 못한 과목은 고른 것처럼 보이지 않게 한다. */}
            {!(SEMESTER_NAMES as string[]).includes(draft.semester) && (
              <option value={draft.semester} disabled={!draft.semester}>
                {draft.semester || '학기 선택'}
              </option>
            )}
            {SEMESTER_NAMES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field label="학점">
        {(id) => (
          <Input
            id={id}
            type="number"
            required
            min={0}
            max={30}
            className="tabular-nums"
            value={draft.credit}
            onChange={(e) => patch({ credit: number(e.target.value) })}
          />
        )}
      </Field>
      <Field label="성적">
        {(id) => (
          <Input
            id={id}
            placeholder="수강 중"
            value={draft.grade ?? ''}
            onChange={(e) => patch({ grade: e.target.value })}
          />
        )}
      </Field>
      <div className="col-span-2 space-y-2">
        <p className="text-sm">타대 학점 인정</p>
        <CreditRecognitionSelect
          label="타대 학점 인정"
          value={draft.creditRecognition}
          onChange={(creditRecognition) => patch({ creditRecognition })}
        />
      </div>
      <div className="col-span-full flex flex-wrap gap-2">
        <Button type="submit">{submitLabel}</Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          취소
        </Button>
        {onRemove && (
          <Button
            type="button"
            variant="link"
            onClick={onRemove}
            className="text-destructive hover:text-destructive ml-auto hover:bg-red-50"
          >
            과목 삭제
          </Button>
        )}
      </div>
    </form>
  );
}

let fieldId = 0;
function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: (id: string) => React.ReactNode;
}) {
  const [id] = useState(() => `course-field-${fieldId++}`);
  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
    </div>
  );
}
