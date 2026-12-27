import { useEffect } from 'react';
import { useGraduationStore } from '@/lib/stores/useGraduationStore';

/** 파일만 올리고 확인을 누르지 않은 채 다른 화면으로 가도 졸업 요건을 계산한다. */
export function useEnsureOutcome() {
  const { parsed, gradStatus, isRegeneratingOutcome, outcomeRegenerationError, regenerateOutcome } =
    useGraduationStore();
  useEffect(() => {
    if (parsed && !gradStatus && !isRegeneratingOutcome && !outcomeRegenerationError) void regenerateOutcome();
  }, [parsed, gradStatus, isRegeneratingOutcome, outcomeRegenerationError, regenerateOutcome]);
}
