import { render } from '@testing-library/react';
import { useEnsureOutcome } from '../lib/hooks/useEnsureOutcome';
import { useGraduationStore } from '../lib/stores/useGraduationStore';

jest.mock('uuid', () => ({ v4: () => 'id' }));

const parsed = { studentId: '20200000', userTakenCourseList: [] };
function Page() {
  useEnsureOutcome();
  return null;
}

describe('useEnsureOutcome', () => {
  it.each([
    ['calculates when a transcript has no result yet', { parsed }, 1],
    ['waits for a calculation that is running', { parsed, isRegeneratingOutcome: true }, 0],
    ['leaves a failed calculation to the retry button', { parsed, outcomeRegenerationError: '실패' }, 0],
    ['does nothing without a transcript', { parsed: null }, 0],
  ])('%s', (_name, state, calls) => {
    const regenerateOutcome = jest.fn(async () => undefined);
    useGraduationStore.setState({
      gradStatus: null,
      isRegeneratingOutcome: false,
      outcomeRegenerationError: null,
      regenerateOutcome,
      ...state,
    });
    render(<Page />);
    expect(regenerateOutcome).toHaveBeenCalledTimes(calls);
  });
});
