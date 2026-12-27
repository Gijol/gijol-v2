import React, { useEffect, useRef, useState } from 'react';
import type { SectionOffering } from '@/lib/types/timetable';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Check, Copy } from 'lucide-react';

const DAY_TO_KOREAN: Record<string, string> = {
  MON: '월',
  TUE: '화',
  WED: '수',
  THU: '목',
  FRI: '금',
  SAT: '토',
  SUN: '일',
};

interface CourseSectionItemProps {
  section: SectionOffering;
  isAdded: boolean;
  isConflict: boolean;
  onAdd: (section: SectionOffering) => void;
  onRemove: (section: SectionOffering) => void;
  onMouseEnter: (section: SectionOffering) => void;
  onMouseLeave: () => void;
  hideBorder?: boolean; // Hide bottom border for last item
}

export function CourseSectionItem({
  section,
  isAdded,
  isConflict,
  onAdd,
  onRemove,
  onMouseEnter,
  onMouseLeave,
  hideBorder = false,
}: CourseSectionItemProps) {
  const [isCopied, setIsCopied] = useState(false);
  const copyFeedbackTimeoutRef = useRef<number>();

  useEffect(
    () => () => {
      if (copyFeedbackTimeoutRef.current) window.clearTimeout(copyFeedbackTimeoutRef.current);
    },
    [],
  );

  const handleAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isAdded) {
      onRemove(section);
    } else if (!isConflict) {
      onAdd(section);
    }
  };

  const handleCopyCourseCode = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    await navigator.clipboard.writeText(section.course_code);
    setIsCopied(true);
    if (copyFeedbackTimeoutRef.current) window.clearTimeout(copyFeedbackTimeoutRef.current);
    copyFeedbackTimeoutRef.current = window.setTimeout(() => setIsCopied(false), 1600);
  };

  const instructors = section.instructors.map((i) => i.name).join(', ') || '교수 미정';

  const meetingInfo = section.meetings
    .map((m) => {
      const day = DAY_TO_KOREAN[m.day] || m.day;
      return `${day} ${m.start}~${m.end}`;
    })
    .join(', ');
  const blocked = isConflict && !isAdded;

  return (
    <article
      className={cn(
        'flex w-full min-w-0 items-center gap-3 py-3 pr-1 pl-2 transition-colors [contain-intrinsic-size:auto_92px] [content-visibility:auto]',
        !hideBorder && 'border-border border-b',
        isAdded ? 'bg-accent' : 'hover:bg-muted',
      )}
      onMouseEnter={() => onMouseEnter(section)}
      onMouseLeave={onMouseLeave}
      onFocus={() => onMouseEnter(section)}
      onBlur={onMouseLeave}
    >
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 leading-snug font-bold">{section.title}</h3>
        <div className="text-muted-foreground mt-0.5 flex min-w-0 items-center text-sm">
          <span className="shrink-0" translate="no">
            {section.course_code}-{section.section}
          </span>
          <button
            type="button"
            onClick={handleCopyCourseCode}
            className="hover:text-foreground relative flex size-7 shrink-0 touch-manipulation items-center justify-center rounded transition-colors after:absolute after:-inset-2 after:content-[''] pointer-fine:after:hidden"
            aria-label={`${section.course_code} 강의 코드 복사`}
            title="강의 코드 복사"
          >
            {isCopied ? (
              <Check aria-hidden="true" className="text-primary size-3.5" />
            ) : (
              <Copy aria-hidden="true" className="size-3.5" />
            )}
          </button>
          <span className="sr-only" role="status" aria-live="polite">
            {isCopied ? `${section.course_code} 복사됨` : ''}
          </span>
          <span className="shrink-0">{section.hours?.credits ?? 0}학점</span>
          <span className="ml-2 min-w-0 truncate" title={instructors}>
            {instructors}
          </span>
        </div>
        <p className="text-sm">{meetingInfo || '시간 미정'}</p>
      </div>
      {blocked ? (
        <span className="text-muted-foreground min-w-16 shrink-0 text-center text-sm">겹침</span>
      ) : (
        <Button
          size="sm"
          variant={isAdded ? 'link' : 'outline'}
          onClick={handleAction}
          aria-label={`${section.title} ${isAdded ? '빼기' : '담기'}`}
          className="min-w-16 px-2"
        >
          {isAdded ? '빼기' : '담기'}
        </Button>
      )}
    </article>
  );
}
