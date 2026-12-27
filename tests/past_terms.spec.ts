import type { UserStatusType, UserTakenCourse } from '@lib/types/index';
import { buildPastTerms, countRegularTerms } from '@/features/graduation/plan/past-terms';
import { layoutPlan, type Need } from '@/features/graduation/plan/plan';
import { migratePersistedGraduationState } from '@/lib/stores/graduation-persistence';
import { applyEditableRowsToUserStatus, toEditableRows } from '@/lib/utils/graduation/parse-to-editable-rows';
import { normalizeSemester } from '@/lib/utils/course/semester';

jest.mock('uuid', () => ({ v4: () => 'id' }));

const course = (year: number, semester: string, grade = 'A0', credit = 3): UserTakenCourse => ({
  year,
  semester,
  grade,
  credit,
  courseCode: `EC${year}`,
  courseName: '과목',
  courseType: 'E',
});
const transcript = (...userTakenCourseList: UserTakenCourse[]): UserStatusType => ({
  studentId: '20200000',
  userTakenCourseList,
});

/** 2020-2와 2023-2~2025-2를 쉰 학생. 두 과목은 확인 화면에서 고쳐 학기가 ‘1’, ‘2’로 저장됐다. */
const withLeave = transcript(
  course(2020, '1학기'),
  course(2021, '1학기'),
  course(2021, '1', 'S', 0),
  course(2021, '2학기'),
  course(2022, '1학기'),
  course(2022, '2학기'),
  course(2023, '1학기'),
  course(2023, '여름학기'),
  course(2026, '1학기'),
  course(2026, '2학기', ''),
  course(2026, '2', ''),
);

const thesis: Need = {
  key: 'thesis-ii',
  label: '학사논문연구 II',
  credits: [3],
  measure: 'count',
  group: 'etcMandatory:',
  placement: 'last',
  source: {},
};

describe('past terms', () => {
  it('counts only regular terms the student attended, once each', () => {
    const past = buildPastTerms(withLeave);
    expect(past.map((term) => term.label)).toEqual([
      '1-1',
      '1-2',
      '2-1',
      '2-2',
      '3-1',
      '3-2',
      '2023 여름',
      '4-1',
      '4-2',
    ]);
    expect(countRegularTerms(past)).toBe(8);
    expect(past[1].courses).toHaveLength(2);
  });

  it('starts the remaining terms right after the attended ones', () => {
    const plan = layoutPlan({
      needs: [thesis],
      picks: {},
      totalCredits: 132,
      finishedTerms: countRegularTerms(buildPastTerms(withLeave)),
      takenCodes: new Set(),
    });
    expect(plan.terms.map((term) => term.id)).toEqual(['5-1']);
  });

  it('marks a term without grades as in progress', () => {
    const past = buildPastTerms(withLeave);
    expect(past.filter((term) => term.inProgress).map((term) => term.label)).toEqual(['4-2']);
  });

  it('does not count a course without a year as an attended term', () => {
    const past = buildPastTerms(transcript(course(0, '1학기'), course(2024, '1학기')));
    expect(past.map((term) => term.label)).toEqual(['학기 미정', '1-1']);
    expect(countRegularTerms(past)).toBe(1);
  });

  it('does not count a term in which every course was withdrawn', () => {
    const past = buildPastTerms(
      transcript(
        course(2023, '1학기'),
        course(2024, '1학기', 'W'),
        course(2024, '2학기', 'W'),
        course(2024, '2학기', 'B0'),
      ),
    );
    expect(past.map(({ label, credits }) => [label, credits])).toEqual([
      ['1-1', 3],
      ['2024 1학기', 0],
      ['1-2', 3],
    ]);
  });

  it('does not count recognised courses taken before admission, but keeps an exchange term', () => {
    const recognised = (year: number, semester: string): UserTakenCourse => ({
      ...course(year, semester),
      creditRecognition: { status: 'approved' } as UserTakenCourse['creditRecognition'],
    });
    const past = buildPastTerms(
      transcript(recognised(2019, '2학기'), course(2020, '1학기'), recognised(2020, '2학기'), course(2021, '1학기')),
    );
    expect(past.map(({ label }) => label)).toEqual(['입학 전', '1-1', '1-2', '2-1']);
  });

  it('leaves out terms before the entry year the student set, marked as recognised or not', () => {
    const past = buildPastTerms(transcript(course(2019, '2학기', 'S'), course(2020, '1학기')));
    expect(past.map(({ label }) => label)).toEqual(['입학 전', '1-1']);
    expect(countRegularTerms(buildPastTerms(transcript(course(2020, '2학기'), course(2021, '1학기')), 2021))).toBe(1);
  });

  it('repairs transcripts that were saved with split terms', () => {
    const { parsed } = migratePersistedGraduationState({ parsed: withLeave });
    expect(new Set(parsed!.userTakenCourseList.map(({ semester }) => semester))).toEqual(
      new Set(['1학기', '2학기', '여름학기']),
    );
  });

  it('keeps one name for a semester after editing', () => {
    const edited = applyEditableRowsToUserStatus(withLeave, toEditableRows(withLeave));
    expect(edited.userTakenCourseList.map(({ semester }) => semester)).not.toContain('1');
    expect(['봄', ' 1 ', '1학기', 'Spring'].map(normalizeSemester)).toEqual(['1학기', '1학기', '1학기', '1학기']);
    expect(normalizeSemester('교환학생')).toBe('교환학생');
  });
});
