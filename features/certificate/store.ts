import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { OverseasCredit } from './official-form';
import type { CertificateRowKey } from './rows';

export interface CertificateProfile {
  graduationYear: number;
  graduationMonth: 2 | 8;
  /** 비어 있으면 주전공 이름을 쓴다. */
  affiliation: string;
  name: string;
  contact: string;
}

const EMPTY_OVERSEAS: OverseasCredit = { credits: 0, university: '', subjects: '', semester: '' };

/** 지금부터 가장 가까운 졸업 시기 (2월, 8월). */
function nextGraduation(now = new Date()): Pick<CertificateProfile, 'graduationYear' | 'graduationMonth'> {
  const month = now.getMonth() + 1;
  if (month <= 2) return { graduationYear: now.getFullYear(), graduationMonth: 2 };
  if (month <= 8) return { graduationYear: now.getFullYear(), graduationMonth: 8 };
  return { graduationYear: now.getFullYear() + 1, graduationMonth: 2 };
}

const initial = () => ({
  profile: { ...nextGraduation(), affiliation: '', name: '', contact: '' } as CertificateProfile,
  overrides: {} as Record<string, CertificateRowKey>,
  /** 졸업학기에 들을 학사논문연구 II를 수강 중 칸에 미리 적는다. */
  plannedThesis: false,
  summerSession: EMPTY_OVERSEAS,
  studyAbroad: EMPTY_OVERSEAS,
});

type CertificateData = ReturnType<typeof initial>;
interface CertificateState extends CertificateData {
  update: (patch: Partial<CertificateData>) => void;
  setProfile: (patch: Partial<CertificateProfile>) => void;
  moveCourse: (id: string, row: CertificateRowKey | null) => void;
}

/** 자동 배정 결과는 저장하지 않고 학생이 직접 바꾼 것만 저장한다. */
export const useCertificateStore = create<CertificateState>()(
  persist(
    (set) => ({
      ...initial(),
      update: (patch) => set(patch),
      setProfile: (patch) => set((state) => ({ profile: { ...state.profile, ...patch } })),
      moveCourse: (id, row) =>
        set((state) => {
          const overrides = { ...state.overrides };
          if (row) overrides[id] = row;
          else delete overrides[id];
          return { overrides };
        }),
    }),
    { name: 'certificate-storage-v3' },
  ),
);
