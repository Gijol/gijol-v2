import { useMemo } from 'react';
import { buildCourseListWithPeriod, calcAverageGrade, calcAverageGradeForCourseCodes } from '@utils/course/analytics';
import { useGraduationStore } from '../stores/useGraduationStore';

/** 학기별 과목과 전체, 전공 평점 */
export function useMyCourseOverview() {
  const { parsed, gradStatus } = useGraduationStore();
  const courseListWithPeriod = useMemo(() => buildCourseListWithPeriod(parsed), [parsed]);
  const courses = useMemo(
    () => courseListWithPeriod.flatMap((term) => term.userTakenCourseList ?? []),
    [courseListWithPeriod],
  );
  const overallAverageGrade = useMemo(() => calcAverageGrade(courses), [courses]);
  const majorAverageGrade = useMemo(
    () =>
      calcAverageGradeForCourseCodes(
        courses,
        (gradStatus?.graduationCategory.major.userTakenCoursesList.takenCourses ?? []).map(
          (course) => course.courseCode,
        ),
      ),
    [courses, gradStatus],
  );
  return { parsed, courseListWithPeriod, overallAverageGrade, majorAverageGrade };
}
