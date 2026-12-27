export interface RoadmapTrack {
  slug: string;
  name: string;
}

export interface RoadmapGroup {
  /** 주전공 코드. 부전공 묶음에는 없다. */
  code?: string;
  name: string;
  tracks: readonly RoadmapTrack[];
}

/** DB/roadmap/presets에 있는 로드맵을 학과별로 묶은 차례 */
export const ROADMAP_GROUPS: readonly RoadmapGroup[] = [
  {
    code: 'EC',
    name: '전기전자컴퓨터공학과',
    tracks: [
      { slug: 'EECS_CORE', name: 'CS 코어' },
      { slug: 'EECS_AI', name: 'AI' },
      { slug: 'EECS_NETWORK', name: '통신/네트워크' },
      { slug: 'EECS_SIGNAL_PROCESSING', name: '신호처리' },
      { slug: 'EECS_SEMICONDUCTOR', name: '반도체/광' },
    ],
  },
  {
    code: 'MA',
    name: '신소재공학과',
    tracks: [
      { slug: 'MATERIAL_ELECTRONICS', name: '전자재료' },
      { slug: 'MATERIAL_POLYMER', name: '고분자재료' },
    ],
  },
  {
    code: 'MC',
    name: '기계로봇공학과',
    tracks: [
      { slug: 'MECHANICAL_ENGINEERING', name: '기본 이수체계' },
      { slug: 'MECHANICAL_ENGINEERING_ADVANCED', name: '심화 과목 선후수' },
    ],
  },
  { code: 'EV', name: '환경·에너지공학과', tracks: [{ slug: 'EARTH_ENGINEERING', name: '기본 이수체계' }] },
  {
    code: 'BS',
    name: '생명과학과',
    tracks: [
      { slug: 'BIOSCIENCE_EVEN_YEAR', name: '짝수년 입학' },
      { slug: 'BIOSCIENCE_ODD_YEAR', name: '홀수년 입학' },
      { slug: 'BIOSCIENCE_RESEARCH', name: '연구분야별' },
    ],
  },
  { code: 'PS', name: '물리·광과학과', tracks: [{ slug: 'PHYSICAL_OPTICS', name: '기본 이수체계' }] },
  {
    code: 'CH',
    name: '화학과',
    tracks: [
      { slug: 'CHEMISTRY_PHYSICAL_ANALYTICS', name: '물리/분석화학' },
      { slug: 'CHEMISTRY_ORGANIC_INORGANIC', name: '유기/무기화학' },
      { slug: 'CHEMISTRY_BIO', name: '생명화학' },
    ],
  },
  {
    name: '부전공',
    tracks: [
      { slug: 'CONVERGENCE_AI', name: 'AI융합' },
      { slug: 'MATH_MINOR', name: '수리과학' },
      { slug: 'BIOMEDICAL_ENGINEERING', name: '의생명' },
      { slug: 'CONVERGENCE_ENERGY', name: '에너지' },
      { slug: 'CONVERGENCE_CULTURE', name: '문화기술' },
      { slug: 'CONVERGENCE_ROBOT', name: '지능로봇' },
    ],
  },
  {
    name: '인문사회 부전공',
    tracks: [
      { slug: 'BASIC_ECONOMICS', name: '경제·경영' },
      { slug: 'BASIC_LITERATURE_HISTORY', name: '문학과 역사' },
      { slug: 'BASIC_LAW_POLITICS', name: '법과 정치' },
      { slug: 'BASIC_SCIENCE_SOCIETY', name: '과학기술과 사회' },
      { slug: 'BASIC_HEART', name: '마음과 행동' },
    ],
  },
];

export const findRoadmapGroup = (slug: string): RoadmapGroup | undefined =>
  ROADMAP_GROUPS.find((group) => group.tracks.some((track) => track.slug === slug));
