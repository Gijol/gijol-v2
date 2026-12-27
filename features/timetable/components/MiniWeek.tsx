import { getScheduledSpansFromPlan } from '@/features/timetable/plan-model';
import { parseColor } from '@/features/timetable/selectors';
import { timeToMinutes } from '@/features/timetable/transform';
import type { TimetablePlanAlternative } from '@/lib/types/timetable-plan';

const START = 9 * 60;
const END = 19 * 60;

/** 시간표를 열지 않고도 한 주의 모양을 알아보게 하는 작은 그림 */
export function MiniWeek({ plan }: { plan: TimetablePlanAlternative }) {
  const spans = getScheduledSpansFromPlan(plan).filter((span) => span.start_time && span.end_time);
  return (
    <div
      aria-hidden="true"
      className="border-border divide-border grid h-32 grid-cols-5 divide-x overflow-hidden rounded-md border"
    >
      {[1, 2, 3, 4, 5].map((day) => (
        <div key={day} className="relative">
          {spans
            .filter((span) => span.week_day === day)
            .map((span) => {
              const top = Math.max(0, (timeToMinutes(span.start_time) - START) / (END - START));
              const bottom = Math.min(1, (timeToMinutes(span.end_time) - START) / (END - START));
              if (bottom <= top) return null;
              const { bg, border } = parseColor(span.color || '');
              return (
                <span
                  key={span.nanoid}
                  className="absolute inset-x-0.5 rounded-sm border"
                  style={{
                    top: `${top * 100}%`,
                    height: `${(bottom - top) * 100}%`,
                    backgroundColor: bg,
                    borderColor: border,
                  }}
                />
              );
            })}
        </div>
      ))}
    </div>
  );
}
