import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { useTimetablePlanStore } from '@/lib/stores/timetable-plan.store';
import type { Meeting, SectionOffering } from '@/lib/types/timetable';

const DAYS: Array<{ value: Meeting['day']; label: string }> = [
  { value: 'MON', label: '월요일' },
  { value: 'TUE', label: '화요일' },
  { value: 'WED', label: '수요일' },
  { value: 'THU', label: '목요일' },
  { value: 'FRI', label: '금요일' },
  { value: 'SAT', label: '토요일' },
  { value: 'SUN', label: '일요일' },
];

interface ManualCourseDialogProps {
  planId: string;
}

type ManualCourseErrorField = 'courseCode' | 'title' | 'credits' | 'time';
type ManualCourseError = { field: ManualCourseErrorField; message: string };

export function ManualCourseDialog({ planId }: ManualCourseDialogProps) {
  const addSectionDirect = useTimetablePlanStore((state) => state.addSectionDirect);
  const [open, setOpen] = useState(false);
  const [courseCode, setCourseCode] = useState('');
  const [title, setTitle] = useState('');
  const [credits, setCredits] = useState('3');
  const [instructor, setInstructor] = useState('');
  const [day, setDay] = useState<Meeting['day']>('MON');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [room, setRoom] = useState('');
  const [formError, setFormError] = useState<ManualCourseError | null>(null);
  const courseCodeRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const creditsRef = useRef<HTMLInputElement>(null);
  const startRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setCourseCode('');
    setTitle('');
    setCredits('3');
    setInstructor('');
    setDay('MON');
    setStart('');
    setEnd('');
    setRoom('');
    setFormError(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedCode = courseCode.trim().toUpperCase();
    const normalizedTitle = title.trim();
    const creditValue = Number(credits);
    if (!normalizedTitle) {
      setFormError({ field: 'title', message: '과목명을 입력해 주세요.' });
      titleRef.current?.focus();
      return;
    }
    if (!normalizedCode) {
      setFormError({ field: 'courseCode', message: '과목번호를 입력해 주세요.' });
      courseCodeRef.current?.focus();
      return;
    }
    if (!Number.isFinite(creditValue) || creditValue < 0) {
      setFormError({ field: 'credits', message: '0 이상의 숫자를 입력해 주세요.' });
      creditsRef.current?.focus();
      return;
    }
    if ((start || end) && (!start || !end || start >= end)) {
      setFormError({ field: 'time', message: '종료 시간은 시작 시간보다 늦어야 해요.' });
      startRef.current?.focus();
      return;
    }

    const meetings: Meeting[] = start && end ? [{ day, start, end, room: room.trim() || null }] : [];
    const manualSection: SectionOffering = {
      no: -1,
      department: '사용자 추가',
      course_code: normalizedCode,
      section: '직접',
      title: normalizedTitle,
      category: '직접 추가',
      subcategory: null,
      program: '사용자 추가',
      hours: { lecture_hours: 0, lab_hours: 0, credits: creditValue },
      meetings,
      capacity: 0,
      capacity_status: 'pending',
      language: null,
      instructors: instructor.trim() ? [{ name: instructor.trim(), staff_id: '' }] : [],
    };

    addSectionDirect(planId, manualSection);
    setOpen(false);
    reset();
  };

  const errorId = (field: ManualCourseErrorField) => `manual-${field}-error`;
  const errorProps = (field: ManualCourseErrorField) => ({
    'aria-invalid': formError?.field === field,
    'aria-describedby': formError?.field === field ? errorId(field) : undefined,
  });
  const errorText = (field: ManualCourseErrorField) =>
    formError?.field === field && (
      <p id={errorId(field)} role="alert" className="text-destructive text-sm">
        {formError.message}
      </p>
    );
  const clearError = (field: ManualCourseErrorField) => {
    if (formError?.field === field) setFormError(null);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">직접 추가</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto overscroll-contain">
        <DialogHeader>
          <DialogTitle>목록에 없는 과목 추가</DialogTitle>
          <DialogDescription>과목명, 과목번호, 학점만 있으면 돼요.</DialogDescription>
        </DialogHeader>
        <form id="manual-course-form" className="grid grid-cols-2 gap-4" onSubmit={handleSubmit} noValidate>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="manual-title">과목명</Label>
            <Input
              id="manual-title"
              ref={titleRef}
              autoComplete="off"
              required
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                clearError('title');
              }}
              {...errorProps('title')}
            />
            {errorText('title')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="manual-code">과목번호</Label>
            <Input
              id="manual-code"
              ref={courseCodeRef}
              autoComplete="off"
              spellCheck={false}
              required
              placeholder="AI5003"
              value={courseCode}
              onChange={(event) => {
                setCourseCode(event.target.value);
                clearError('courseCode');
              }}
              {...errorProps('courseCode')}
            />
            {errorText('courseCode')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="manual-credits">학점</Label>
            <Input
              id="manual-credits"
              ref={creditsRef}
              autoComplete="off"
              inputMode="decimal"
              min="0"
              step="0.5"
              type="number"
              required
              value={credits}
              onChange={(event) => {
                setCredits(event.target.value);
                clearError('credits');
              }}
              {...errorProps('credits')}
            />
            {errorText('credits')}
          </div>
          <div className="col-span-2 space-y-1.5 sm:col-span-1">
            <Label htmlFor="manual-day">요일</Label>
            <NativeSelect
              id="manual-day"
              value={day}
              onChange={(event) => setDay(event.target.value as Meeting['day'])}
            >
              {DAYS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="col-span-2 grid grid-cols-2 gap-4 sm:col-span-1 sm:gap-2">
            {(
              [
                ['manual-start', '시작', start, setStart, startRef],
                ['manual-end', '종료', end, setEnd, undefined],
              ] as const
            ).map(([id, label, value, setValue, ref]) => (
              <div key={id} className="min-w-0 space-y-1.5">
                <Label htmlFor={id}>{label}</Label>
                <Input
                  id={id}
                  ref={ref}
                  type="time"
                  className="px-2"
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value);
                    clearError('time');
                  }}
                  {...errorProps('time')}
                />
              </div>
            ))}
          </div>
          {formError?.field === 'time' && <div className="col-span-2">{errorText('time')}</div>}
          <div className="space-y-1.5">
            <Label htmlFor="manual-instructor">교수</Label>
            <Input
              id="manual-instructor"
              autoComplete="off"
              value={instructor}
              onChange={(event) => setInstructor(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="manual-room">강의실</Label>
            <Input id="manual-room" autoComplete="off" value={room} onChange={(event) => setRoom(event.target.value)} />
          </div>
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            취소
          </Button>
          <Button type="submit" form="manual-course-form">
            추가
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
