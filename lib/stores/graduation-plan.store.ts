import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Picks, PlanCourse } from '@features/graduation/plan/plan';
import { GRADUATION_PLAN_STATE_KEY } from './storage-key';

type GraduationPlanState = {
  /** 칸 id별로 담은 과목. 졸업 판정에는 넣지 않는다. */
  picks: Picks;
  put: (slotId: string, course: PlanCourse) => void;
  remove: (slotId: string) => void;
  replaceAll: (picks: Picks) => void;
};

export const useGraduationPlanStore = create<GraduationPlanState>()(
  persist(
    (set) => ({
      picks: {},
      put: (slotId, course) => set(({ picks }) => ({ picks: { ...picks, [slotId]: course } })),
      remove: (slotId) =>
        set(({ picks }) => {
          const next = { ...picks };
          delete next[slotId];
          return { picks: next };
        }),
      replaceAll: (picks) => set({ picks }),
    }),
    { name: GRADUATION_PLAN_STATE_KEY, version: 1, partialize: ({ picks }) => ({ picks }) },
  ),
);
