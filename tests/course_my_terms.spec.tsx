import { render, screen } from '@testing-library/react';
import CourseMyTerms from '../features/courses/components/course-my-terms';
import type { CourseListWithPeriod } from '../lib/utils/status';

const data: CourseListWithPeriod[] = [
  {
    year: 2025,
    semester_idx: 0,
    semester_str: '1학기',
    grade: 2.25,
    userTakenCourseList: [
      { courseCode: 'EC2201', courseName: '회로이론', courseType: '전공', credit: 3, grade: 'A0' },
      { courseCode: 'EC2999', courseName: '낙제 과목', courseType: '전공', credit: 3, grade: 'F' },
    ],
  },
];

describe('CourseMyTerms', () => {
  it('keeps every grade private until requested', () => {
    const { rerender } = render(<CourseMyTerms data={data} gradesVisible={false} />);
    expect(screen.getAllByText('•••')).toHaveLength(3);
    expect(screen.queryByText('A0')).not.toBeInTheDocument();
    expect(screen.queryByText('2.25')).not.toBeInTheDocument();

    rerender(<CourseMyTerms data={data} gradesVisible />);
    expect(screen.getByText('A0')).toBeInTheDocument();
    expect(screen.getByText('2.25')).toBeInTheDocument();
  });

  it('lists an F course without counting it as earned credit', () => {
    render(<CourseMyTerms data={data} gradesVisible />);
    expect(screen.getByText('낙제 과목')).toBeInTheDocument();
    // 회로이론 3학점, 낙제 과목 3학점, 학기 합계 3학점
    expect(screen.getAllByText('3학점')).toHaveLength(3);
    expect(screen.queryByText('6학점')).not.toBeInTheDocument();
  });
});
