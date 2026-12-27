import { SectionOffering, SelectedSection, TimetableSpan } from '@/lib/types/timetable';
import { meetingToSpan } from './transform';

/**
 * Converts a selected section into a list of TimetableSpans.
 * If the section has no meetings, creates a placeholder span for off-grid display.
 */
export function sectionToSpans(selected: SelectedSection, type: TimetableSpan['type'] = 'scheduled'): TimetableSpan[] {
  // If no meetings, create a placeholder span for off-grid section
  if (selected.section.meetings.length === 0) {
    return [
      {
        nanoid: `${selected.id}-placeholder`,
        week_day: -1, // Invalid day signals no time slot
        start_time: '',
        end_time: '',
        courseCode: selected.section.course_code,
        sectionId: selected.id,
        type,
        color: selected.color,
        title: selected.section.title,
      },
    ];
  }

  return selected.section.meetings.map((meeting) =>
    meetingToSpan(meeting, selected.section.course_code, selected.id, type, selected.color, selected.section.title),
  );
}

/** 과목 구분용 옅은 색. 글자로 먼저 읽히고 색은 거들기만 한다. */
export const COURSE_COLORS = [
  { bg: '#E9EFFD', border: '#8FA6DE' },
  { bg: '#EDF0F5', border: '#A5AEC0' },
  { bg: '#E4F0F2', border: '#86B0B9' },
  { bg: '#EFEBF7', border: '#ABA0CC' },
  { bg: '#F5F0E4', border: '#C6B384' },
  { bg: '#E9F1E7', border: '#98B793' },
  { bg: '#F6EAEC', border: '#CB9BA3' },
];

/** 예전에 저장한 시간표의 테두리 색. 같은 순서의 새 색으로 바꿔 보여준다. */
const OLD_BORDERS = [
  '#60a5fa',
  '#4ade80',
  '#facc15',
  '#818cf8',
  '#38bdf8',
  '#fb923c',
  '#a78bfa',
  '#22d3ee',
  '#c084fc',
  '#34d399',
  '#fb7185',
  '#e879f9',
];

export function getNextColor(usedColors: string[]): string {
  const available = COURSE_COLORS.filter((c) => !usedColors.includes(`${c.bg}|${c.border}`));
  if (available.length > 0) return `${available[0].bg}|${available[0].border}`;
  const next = COURSE_COLORS[usedColors.length % COURSE_COLORS.length];
  return `${next.bg}|${next.border}`;
}

export function parseColor(colorStr: string): { bg: string; border: string } {
  const [bg, border] = colorStr.split('|');
  const old = OLD_BORDERS.indexOf(border?.toLowerCase());
  if (old >= 0) return COURSE_COLORS[old % COURSE_COLORS.length];
  return { bg: bg || COURSE_COLORS[0].bg, border: border || COURSE_COLORS[0].border };
}
