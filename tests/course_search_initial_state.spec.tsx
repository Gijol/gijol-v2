import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CourseSearchPage from '../pages/dashboard/course/search';
import { useGraduationStore } from '../lib/stores/useGraduationStore';

const emptyPage = {
  content: [],
  page: 1,
  pageSize: 24,
  totalElements: 0,
  totalPages: 0,
  facets: { departments: [], terms: ['2026-1', '2026-2'] },
};
type GradStatus = NonNullable<ReturnType<typeof useGraduationStore.getState>['gradStatus']>;

describe('course search', () => {
  const originalFetch = global.fetch;
  const mockFetch = (response: () => Promise<unknown>) => {
    const mock = jest.fn(response);
    global.fetch = mock as unknown as typeof fetch;
    return () => (mock.mock.calls as unknown as Array<[RequestInfo | URL]>).map(([url]) => String(url));
  };
  const ok = async () => ({ ok: true, json: async () => emptyPage });

  afterEach(() => {
    cleanup();
    act(() => {
      useGraduationStore.setState({ gradStatus: null, takenCourses: [], userMajor: '', userMinors: [] });
    });
    global.fetch = originalFetch;
  });

  it('shows quick conditions and placeholders while loading', () => {
    mockFetch(() => new Promise(() => undefined));
    render(<CourseSearchPage />);
    expect(screen.getByRole('status', { name: '강의를 불러오는 중' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '전공 강의' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '내 부족 영역 과목' })).not.toBeInTheDocument();
  });

  it('offers the newest term and turns a quick condition on and off', async () => {
    const user = userEvent.setup();
    const urls = mockFetch(ok);
    render(<CourseSearchPage />);
    await screen.findByRole('button', { name: '2026 2학기 개설' });

    const lab = screen.getByRole('button', { name: '실습 과목' });
    await user.click(lab);
    await waitFor(() => expect(urls().at(-1)).toContain('labOnly=true'));
    expect(lab).toHaveAttribute('aria-pressed', 'true');

    await user.click(lab);
    await waitFor(() => expect(urls().at(-1)).not.toContain('labOnly'));
  });

  it('searches named mandatory courses together with the recommendations', async () => {
    const user = userEvent.setup();
    const urls = mockFetch(ok);
    useGraduationStore.setState({
      gradStatus: {
        recommendations: [],
        allRecommendations: [
          { courseCode: 'HS2502', courseName: '인문사회 선택', credit: 3, reason: '', categoryKey: 'humanities' },
        ],
        fineGrainedRequirements: [
          {
            id: 'major-mandatory-rule-1',
            label: '물리 전공필수 PS3103 (0/1과목, 1과목 부족)',
            importance: 'must',
            satisfied: false,
            missingCredits: 1,
          },
        ],
      } as unknown as GradStatus,
    });
    render(<CourseSearchPage />);
    await user.click(await screen.findByRole('button', { name: '내 부족 영역 과목' }));
    await waitFor(() => expect(urls().at(-1)).toContain('courseCode=PS3103'));
    expect(urls().at(-1)).toContain('courseCode=HS2502');
  });

  it('sends the student major and minors for representative tag selection', async () => {
    const urls = mockFetch(ok);
    useGraduationStore.setState({ userMajor: 'AI', userMinors: ['EC'] });
    render(<CourseSearchPage />);
    await waitFor(() =>
      expect(urls().some((url) => url.includes('userMajor=AI') && url.includes('userMinor=EC'))).toBe(true),
    );
  });

  it('says so and offers a retry when the search fails', async () => {
    const user = userEvent.setup();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const urls = mockFetch(async () => ({ ok: false, status: 500 }));
    render(<CourseSearchPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('강의를 불러오지 못했어요.');
    const before = urls().length;
    await user.click(screen.getByRole('button', { name: '다시 불러오기' }));
    await waitFor(() => expect(urls().length).toBeGreaterThan(before));
  });
});
