import { readFileSync } from 'fs';
import { join } from 'path';
import { render, screen } from '@testing-library/react';
import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event';

import { RequirementsList } from '../components/dashboard/requirements-list';
import { uploadAndEvaluate } from '../features/graduation/usecases/uploadAndEvaluate';

function readGraduationMock(filename: string): any {
  return JSON.parse(readFileSync(join(process.cwd(), 'public/mocks/graduation', filename), 'utf8'));
}

describe('RequirementsList evidence', () => {
  const catalogSourceRef = {
    manualYear: 2026,
    page: 33,
    path: 'docs/bachelor_manual/2026_manual.pdf',
    note: '2021 이후 입학생 전공학점 및 연구학점 기준',
  };

  it('shows compact source-backed evidence for fine-grained requirements', async () => {
    const user = userEvent.setup();

    render(
      <RequirementsList
        requirements={[
          {
            domain: '전공',
            required: 33,
            earned: 21,
            satisfied: false,
            messages: [
              '미충족 — 최소 33학점 필요, 현재 21학점 (부족 12학점)',
              '전공 공통 이수학점 (21/33학점, 12학점 부족)',
              '졸업 직전 학기에는 학과 확인이 필요합니다.',
            ],
            courses: [],
            appliedRequirements: [
              {
                id: 'major-credits',
                categoryKey: 'major',
                label: '전공 공통 이수학점 (21/33학점, 12학점 부족)',
                requiredCredits: 33,
                acquiredCredits: 21,
                missingCredits: 12,
                satisfied: false,
                status: 'unsatisfied',
                importance: 'must',
                hint: '전공 12학점이 더 필요합니다.',
                sourceRefs: [catalogSourceRef],
                matchedCourses: [],
              },
            ],
          },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: /전공/ }));

    expect(await screen.findByRole('region', { name: '요건 판정과 학사편람 근거' })).toBeInTheDocument();
    expect(screen.getByText('전공 공통 이수학점')).toBeInTheDocument();
    expect(screen.getAllByText('12학점 부족').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: '2026 편람 33쪽' })).toHaveAttribute(
      'href',
      '/academic-manual/2026.pdf#page=33',
    );
    expect(screen.getAllByText('전공 공통 이수학점')).toHaveLength(1);
    expect(screen.queryByText('전공 12학점이 더 필요합니다.')).not.toBeInTheDocument();
    expect(screen.queryByText('미충족 사항')).not.toBeInTheDocument();
    expect(screen.getByText('졸업 직전 학기에는 학과 확인이 필요합니다.')).toBeInTheDocument();
  });

  it('shows each fine-grained requirement with its own measurement unit', async () => {
    const user = userEvent.setup();

    render(
      <RequirementsList
        requirements={[
          {
            domain: '기타필수',
            required: 8,
            earned: 0,
            satisfied: false,
            messages: [],
            courses: [],
            appliedRequirements: [
              {
                id: 'etc-colloquium',
                categoryKey: 'etcMandatory',
                label: 'GIST대학 콜로퀴움 (0/2회, 2회 부족)',
                requiredCredits: 2,
                acquiredCredits: 0,
                missingCredits: 2,
                unit: 'occurrences',
                satisfied: false,
                status: 'unsatisfied',
                importance: 'must',
                sourceRefs: [catalogSourceRef],
                matchedCourses: [],
              },
            ],
          },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: /기타필수/ }));

    expect(await screen.findByText('2회 부족')).toBeInTheDocument();
    expect(screen.queryByText('2학점 부족')).not.toBeInTheDocument();
  });

  it('does not show the evidence section when no source or context evidence exists', async () => {
    const user = userEvent.setup();

    render(
      <RequirementsList
        requirements={[
          {
            domain: '자유학점',
            required: 0,
            earned: 12,
            satisfied: true,
            messages: [],
            courses: [],
            appliedRequirements: [
              {
                id: 'free-elective',
                categoryKey: 'otherUncheckedClass',
                label: '자유학점',
                requiredCredits: 0,
                acquiredCredits: 12,
                missingCredits: 0,
                satisfied: true,
                importance: 'should',
                matchedCourses: [],
              },
            ],
          },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: /자유학점/ }));

    expect(screen.queryByRole('region', { name: '요건 판정과 학사편람 근거' })).not.toBeInTheDocument();
  });

  it('says once which academic info is missing', async () => {
    const user = userEvent.setup();

    render(
      <RequirementsList
        requirements={[
          {
            domain: '부전공',
            required: 18,
            earned: 6,
            satisfied: false,
            messages: [],
            courses: [],
            catalogNeedsContext: [
              {
                missingContext: ['declarationTerm'],
                rule: {
                  id: 'minor.ai.mandatory.a',
                  kind: 'course-count',
                  label: 'AI 부전공 필수 A그룹',
                  scope: { type: 'program', programKind: 'minor', programCodes: ['AI'] },
                  sourceRefs: [
                    {
                      manualYear: 2026,
                      page: 25,
                      path: 'docs/bachelor_manual/2026_manual.pdf',
                      note: 'AI 부전공 필수 과목',
                    },
                  ],
                },
              },
              {
                missingContext: ['declarationTerm'],
                rule: {
                  id: 'minor.ai.mandatory.b',
                  kind: 'course-count',
                  label: 'AI 부전공 필수 B그룹',
                  scope: { type: 'program', programKind: 'minor', programCodes: ['AI'] },
                  sourceRefs: [
                    {
                      manualYear: 2026,
                      page: 25,
                      path: 'docs/bachelor_manual/2026_manual.pdf',
                      note: 'AI 부전공 필수 과목',
                    },
                  ],
                },
              },
            ],
          },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: /부전공/ }));

    expect(await screen.findByRole('region', { name: '요건 판정과 학사편람 근거' })).toBeInTheDocument();
    expect(screen.getAllByText('선언 학기를 넣으면 필수 과목까지 확인할 수 있어요.')).toHaveLength(1);
  });

  it('renders uploaded pipeline dashboard recommendations with catalog evidence', async () => {
    const user = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
    const mock = readGraduationMock('catalog-lab-uploaded-transcript-2022-1-in-progress.json');
    const result = await uploadAndEvaluate(mock, {
      entryYear: mock.entryYear,
      userMajor: mock.userMajor,
      userMinors: mock.userMinors,
      minorDeclarationTerms: mock.minorDeclarationTerms,
    });
    const humanitiesStatus = result.data?.graduationCategory.humanities;
    const humanitiesRequirements =
      result.data?.fineGrainedRequirements.filter((requirement) => requirement.categoryKey === 'humanities') ?? [];
    const inProgressCourseCodes = new Set(
      mock.takenCourses
        .filter((course: any) => course.gradeStatus === 'in_progress')
        .map((course: any) => course.courseCode),
    );
    const allRecommendationCodes =
      result.data?.allRecommendations.map((recommendation) => recommendation.courseCode) ?? [];

    expect(result.success).toBe(true);
    expect(humanitiesStatus).toBeDefined();
    expect(result.data?.recommendations.map((recommendation) => recommendation.courseCode)).not.toContain('CSE101');
    expect(allRecommendationCodes.some((courseCode) => inProgressCourseCodes.has(courseCode))).toBe(false);

    render(
      <RequirementsList
        requirements={[
          {
            domain: '인문사회',
            required: humanitiesStatus?.minConditionCredits ?? 0,
            earned: humanitiesStatus?.totalCredits ?? 0,
            satisfied: humanitiesStatus?.satisfied ?? false,
            messages: humanitiesStatus?.messages ?? [],
            courses: humanitiesStatus?.userTakenCoursesList.takenCourses ?? [],
            appliedRequirements: humanitiesRequirements,
          },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: /인문사회/ }));

    expect(await screen.findByRole('region', { name: '요건 판정과 학사편람 근거' })).toBeInTheDocument();
    expect(screen.getAllByText('인문사회').length).toBeGreaterThan(0);
    expect(screen.getAllByText('2026 편람 34쪽').length).toBeGreaterThan(0);
    expect(screen.queryByText('CSE101')).not.toBeInTheDocument();
  });
});
