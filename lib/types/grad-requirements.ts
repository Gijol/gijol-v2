import { CategoryKey } from '@features/graduation/domain';

// 세부 요건 단위: 그래프/다이어그램/시간표 추천에 공통으로 쓸 수 있는 정보
export type RequirementImportance = 'must' | 'should';
export type RequirementEvaluationStatus = 'satisfied' | 'unsatisfied' | 'needs_review';

export interface RequirementSource {
  manualYear: number;
  page: number;
  path: string;
  note?: string;
}

export interface MatchedCourseInfo {
  courseCode: string;
  courseName: string;
  credit: number;
  year: number;
  semester: string;
}

export interface ExcludedCourseInfo extends MatchedCourseInfo {
  reason: string;
}

export type RequirementMeasureUnit = 'credits' | 'courses' | 'occurrences' | 'semesters';

export interface FineGrainedRequirement {
  id: string; // 'language-english', 'science-math' 등
  categoryKey: CategoryKey; // languageBasic / scienceBasic ...
  label: string; // UI에 보여줄 이름 (예: '언어의 기초 - 영어 4학점')
  requiredCredits: number;
  acquiredCredits: number;
  missingCredits: number;
  unit?: RequirementMeasureUnit;
  satisfied: boolean;
  status?: RequirementEvaluationStatus;
  importance: RequirementImportance;
  // UI/추천용 힌트
  hint?: string;
  sourceRefs?: readonly RequirementSource[];
  matchedCourses?: MatchedCourseInfo[];
  excludedCourses?: ExcludedCourseInfo[];
  /** 부전공·복수전공 요건이면 어느 프로그램의 요건인지 */
  program?: { code: string; kind: 'minor' | 'doubleMajor'; label: string };
  /** 성적이 확정되지 않은 과목이 충족 근거에 포함됨 */
  includesInProgress?: boolean;
  relatedCoursePatterns?: {
    codePrefixes?: string[];
    nameKeywords?: string[];
  };
}
