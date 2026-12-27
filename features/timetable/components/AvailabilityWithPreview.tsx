import React from 'react';
import { cn } from '@/lib/utils';
import { TimetableSpan } from '@/lib/types/timetable';
import { timeToMinutes, DAY_TO_INT } from '@/features/timetable/transform';
import { parseColor } from '@/features/timetable/selectors';
import { X } from 'lucide-react';

interface AvailabilityWithPreviewProps {
  scheduledSpans: TimetableSpan[];
  previewSpans: TimetableSpan[];
  startTime?: string;
  endTime?: string;
  timeIncrements?: number;
  days?: string[];
  className?: string;
  onRemoveSpan?: (sectionId: string) => void;
  onSpanClick?: (sectionId: string) => void;
  /** 수업이 없는 주말은 감춘다. */
  hideWeekends?: boolean;
  showEmptyHint?: boolean;
}

const DEFAULT_START = '08:30';
const DEFAULT_END = '18:30';
const DEFAULT_INCREMENT = 30;
// Short Korean Day Names
const DEFAULT_DAYS = ['일', '월', '화', '수', '목', '금', '토'];

const DAY_MAP_SHORT: Record<string, string> = {
  일: 'SUN',
  월: 'MON',
  화: 'TUE',
  수: 'WED',
  목: 'THU',
  금: 'FRI',
  토: 'SAT',
};

export function AvailabilityWithPreview({
  scheduledSpans,
  previewSpans,
  startTime = DEFAULT_START,
  endTime = DEFAULT_END,
  timeIncrements = DEFAULT_INCREMENT,
  days = DEFAULT_DAYS,
  className,
  onRemoveSpan,
  onSpanClick,
  hideWeekends = false,
  showEmptyHint = false,
}: AvailabilityWithPreviewProps) {
  const displayDays = days.filter(
    (day) =>
      !hideWeekends ||
      (day !== '일' && day !== '토') ||
      [...scheduledSpans, ...previewSpans].some((span) => span.week_day === DAY_TO_INT[DAY_MAP_SHORT[day]]),
  );
  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  const totalMinutes = endMin - startMin;
  const rowCount = Math.ceil(totalMinutes / timeIncrements);

  const ROW_HEIGHT = 30;
  const HEADER_HEIGHT = 40;
  const TIME_COL_WIDTH = 40;

  const getSpanStyle = (span: TimetableSpan) => {
    const spanStartMin = timeToMinutes(span.start_time);
    const spanEndMin = timeToMinutes(span.end_time);

    if (spanEndMin <= startMin || spanStartMin >= endMin) return null;

    const effectiveStart = Math.max(spanStartMin, startMin);
    const effectiveEnd = Math.min(spanEndMin, endMin);

    const minutesFromTop = effectiveStart - startMin;
    const duration = effectiveEnd - effectiveStart;

    const topPx = (minutesFromTop / timeIncrements) * ROW_HEIGHT;
    const heightPx = (duration / timeIncrements) * ROW_HEIGHT;

    return {
      top: `${topPx}px`,
      height: `${heightPx}px`,
    };
  };

  return (
    <div
      className={cn(
        'border-border bg-background flex h-full flex-col overflow-hidden rounded-lg border select-none',
        className,
      )}
      role="region"
      aria-label="주간 시간표"
    >
      {/* Header */}
      <div className="border-border flex border-b" style={{ height: HEADER_HEIGHT }}>
        <div className="border-border shrink-0 border-r" style={{ width: TIME_COL_WIDTH }} />
        <div className="flex flex-1 overflow-hidden">
          {displayDays.map((day) => (
            <div
              key={day}
              className="border-border flex min-w-0 flex-1 items-center justify-center border-r text-sm last:border-r-0"
            >
              {day}
            </div>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="scrollbar-hide relative flex min-h-0 flex-1 overflow-auto">
        {/* Time Axis */}
        <div
          className="border-border relative z-10 shrink-0 border-r"
          style={{ width: TIME_COL_WIDTH, height: rowCount * ROW_HEIGHT }}
        >
          {Array.from({ length: rowCount + 1 }).map((_, i) => {
            const mins = startMin + i * timeIncrements;
            const h = Math.floor(mins / 60);
            const m = mins % 60;
            if (m !== 0) return null;

            return (
              <div
                key={i}
                className="text-muted-foreground absolute w-full pr-1.5 text-right text-xs"
                style={{
                  top: i === 0 ? 4 : i * ROW_HEIGHT,
                  transform: i === 0 ? undefined : 'translateY(-50%)',
                }}
              >
                {h}
              </div>
            );
          })}
        </div>

        {/* Grid Body */}
        <div className="relative flex-1" style={{ height: rowCount * ROW_HEIGHT }}>
          {/* Horizontal Grid Lines */}
          <div className="pointer-events-none absolute inset-0">
            {Array.from({ length: rowCount }).map((_, i) => {
              const isHour = (startMin + i * timeIncrements) % 60 === 0;
              return (
                <div
                  key={i}
                  className={cn(
                    // 줄은 칸의 아래쪽에 그으므로 30분 칸의 아래가 정각이다.
                    isHour ? 'border-b border-transparent' : 'border-border/70 border-b',
                  )}
                  style={{ height: ROW_HEIGHT, boxSizing: 'border-box' }}
                />
              );
            })}
          </div>

          <div className="absolute inset-0 flex">
            {displayDays.map((day) => {
              const dayKey = DAY_MAP_SHORT[day];
              const dayInt = DAY_TO_INT[dayKey];

              const dayScheduled = scheduledSpans.filter((s) => s.week_day === dayInt);
              const dayPreview = previewSpans.filter((s) => s.week_day === dayInt);

              return (
                <div key={day} className="border-border/70 relative min-w-0 flex-1 border-r last:border-r-0">
                  {/* Scheduled Spans */}
                  {dayScheduled.map((span) => {
                    const style = getSpanStyle(span);
                    if (!style) return null;

                    const colors = parseColor(span.color || '');

                    return (
                      <div
                        key={span.nanoid}
                        className="group/span absolute inset-x-0.5 z-10 flex flex-col overflow-hidden rounded-md border px-1 py-0.5 sm:px-2 sm:py-1.5"
                        style={{ ...style, backgroundColor: colors.bg, borderColor: colors.border }}
                      >
                        <button
                          type="button"
                          className="hover:bg-foreground/5 absolute inset-0 z-0 rounded-md transition-colors"
                          onClick={() => onSpanClick?.(span.sectionId)}
                          aria-label={`${span.title || span.courseCode} 분반 상세 보기`}
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveSpan?.(span.sectionId);
                          }}
                          className="hover:bg-foreground/10 absolute top-0.5 right-0.5 z-20 hidden size-7 items-center justify-center rounded-md opacity-0 transition-[background-color,opacity] duration-150 group-focus-within/span:opacity-100 group-hover/span:opacity-100 sm:pointer-fine:flex"
                          aria-label={`${span.title || span.courseCode} 시간표에서 빼기`}
                        >
                          <X aria-hidden="true" size={16} />
                        </button>
                        <strong className="pointer-events-none relative z-10 line-clamp-4 text-xs leading-tight break-keep sm:line-clamp-3 sm:text-sm">
                          {span.title || span.courseCode}
                        </strong>
                        <span className="text-muted-foreground pointer-events-none relative z-10 mt-0.5 hidden text-xs sm:block">
                          {span.start_time}~{span.end_time}
                        </span>
                      </div>
                    );
                  })}

                  {/* Preview Spans */}
                  {dayPreview.map((span) => {
                    const style = getSpanStyle(span);
                    if (!style) return null;
                    const isConflict = span.color?.includes('rgba(239, 68, 68');
                    return (
                      <div
                        key={span.nanoid}
                        className={cn(
                          'pointer-events-none absolute inset-x-0.5 z-20 flex flex-col items-center justify-center rounded-md border-2 border-dashed p-1 text-center text-sm font-bold',
                          isConflict
                            ? 'border-destructive bg-background/80 text-destructive'
                            : 'border-primary bg-accent/80 text-primary',
                        )}
                        style={{ ...style }}
                      >
                        {isConflict ? '시간이 겹쳐요' : span.title || span.courseCode}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {showEmptyHint && scheduledSpans.length === 0 && previewSpans.length === 0 && (
            <p className="text-muted-foreground pointer-events-none absolute inset-x-0 top-24 z-20 text-center">
              <span className="bg-background px-3 py-1">강의를 담으면 여기에 표시돼요.</span>
            </p>
          )}
        </div>
      </div>

      {/* Off-Grid Courses Section (no time or outside grid hours) */}
      {(() => {
        const offGridSpans = scheduledSpans.filter((span) => {
          // Check if span has no valid time or is outside grid range
          if (!span.start_time || !span.end_time) return true;
          const spanStartMin = timeToMinutes(span.start_time);
          const spanEndMin = timeToMinutes(span.end_time);
          // Outside grid range
          return spanEndMin <= startMin || spanStartMin >= endMin;
        });

        if (offGridSpans.length === 0) return null;

        return (
          <div className="border-border shrink-0 border-t px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground shrink-0 text-sm">시간 미정</span>
              <div className="flex flex-1 flex-wrap items-center gap-1.5 overflow-hidden">
                {offGridSpans.map((span) => {
                  const colors = parseColor(span.color || '');
                  return (
                    <div
                      key={span.nanoid}
                      className="flex items-center rounded-md border pl-2"
                      style={{
                        backgroundColor: colors.bg,
                        borderColor: colors.border,
                      }}
                    >
                      <button
                        type="button"
                        className="min-h-11 max-w-48 min-w-0 truncate rounded-sm py-1.5 text-sm pointer-fine:min-h-0"
                        onClick={() => onSpanClick?.(span.sectionId)}
                        aria-label={`${span.title || span.courseCode} 분반 상세 보기`}
                      >
                        {span.title || span.courseCode}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveSpan?.(span.sectionId);
                        }}
                        className="hover:bg-foreground/10 flex size-11 items-center justify-center rounded-md transition-colors pointer-fine:size-8"
                        aria-label={`${span.title || span.courseCode} 시간표에서 빼기`}
                      >
                        <X aria-hidden="true" size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
