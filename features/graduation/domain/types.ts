import type { CreditRecognition } from '@features/graduation/domain/credit-recognition';
import type { RuleApplicabilityMissingContext } from './rule-catalog/compiler';
import type {
  RequirementCondition,
  RequirementContextProgramCodes,
  RuleCatalogRuleKind,
  RuleCatalogScope,
  RuleProgramKind,
} from './rule-catalog/schema';

/**
 * Domain Types for Graduation Feature
 * Self-contained type definitions, no external lib imports
 */

// ===== Core Course Types =====

export interface TakenCourseType {
  year: number;
  semester: string;
  courseType: string;
  courseName: string;
  courseCode: string;
  creditRecognition?: CreditRecognition;
  credit: number;
  grade: string;
  gradeStatus?: CourseGradeStatus;
  gradeStatusReason?: string;
}

export interface UserTakenCourseListType {
  takenCourses: Array<TakenCourseType>;
}

export type CourseGradeStatus = 'official' | 'in_progress' | 'provisional';

export interface GradeStatusTerm {
  year: number;
  semester: string;
  status: Exclude<CourseGradeStatus, 'official'>;
  courseCount?: number;
  gradeValues?: readonly string[];
  reason?: string;
}

// ===== Category & Status Types =====

export interface SingleCategoryType {
  messages: string[];
  minConditionCredits: number;
  satisfied: boolean;
  totalCredits: number;
  userTakenCoursesList: UserTakenCourseListType;
}

export interface GradCategoriesType {
  languageBasic: SingleCategoryType;
  scienceBasic: SingleCategoryType;
  major: SingleCategoryType;
  minor: SingleCategoryType;
  humanities: SingleCategoryType;
  etcMandatory: SingleCategoryType;
  otherUncheckedClass: SingleCategoryType;
}

export interface GradStatusResponseType {
  graduationCategory: GradCategoriesType;
  totalCredits: number;
  earnedCredits?: number;
  /** 성적 미확정 과목의 학점. totalCredits에 포함되어 있다. */
  inProgressCredits?: number;
  overallStatus: GraduationOverallStatus;
  totalSatisfied: boolean;
  catalogSelection?: GraduationCatalogSelectionSummary;
}

export interface AcademicTerm {
  year: number;
  semester: string;
}

export type MinorDeclarationTerms = Record<string, AcademicTerm | undefined>;

// ===== Rule Catalog Selection Summary =====

export interface CatalogRuleSelectionSummary {
  id: string;
  kind: RuleCatalogRuleKind;
  label?: string;
  scope?: RuleCatalogScope;
  appliesTo?: RequirementCondition;
  evaluatorId?: string;
  sourceRefs?: readonly RequirementSource[];
}

export interface CatalogNeedsContextSummary {
  rule: CatalogRuleSelectionSummary;
  missingContext: readonly RuleApplicabilityMissingContext[];
}

export interface GraduationCatalogSelectionContextSummary {
  entryYear: number;
  programCodes?: RequirementContextProgramCodes;
  declarationTerms?: Partial<Record<RuleProgramKind, AcademicTerm | undefined>>;
  evaluationTerm?: AcademicTerm;
}

export interface GraduationCatalogSelectionSummary {
  context: GraduationCatalogSelectionContextSummary;
  applicableRules: readonly CatalogRuleSelectionSummary[];
  needsContext: readonly CatalogNeedsContextSummary[];
  sourceRefs: readonly RequirementSource[];
}

// ===== Fine-Grained Requirements =====

export type RequirementImportance = 'must' | 'should';
export type RequirementEvaluationStatus = 'satisfied' | 'unsatisfied' | 'needs_review';
export type GraduationOverallStatus = RequirementEvaluationStatus;

export interface RequirementSource {
  manualYear: number;
  page: number;
  path: string;
  note?: string;
}

/** Simplified course info for display in requirements */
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
  id: string;
  categoryKey: CategoryKey;
  label: string;
  requiredCredits: number;
  acquiredCredits: number;
  missingCredits: number;
  unit?: RequirementMeasureUnit;
  satisfied: boolean;
  status?: RequirementEvaluationStatus;
  importance: RequirementImportance;
  hint?: string;
  sourceRefs?: readonly RequirementSource[];
  /** Courses that actually matched/contributed to this requirement */
  matchedCourses: MatchedCourseInfo[];
  /** Courses that matched the requirement domain but did not contribute because of a rule cap or exclusion */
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

// ===== Science Field Types =====

export type ScienceField = 'math' | 'physics' | 'chemistry' | 'biology' | 'sw';

export interface FieldCompletionResult {
  field: ScienceField;
  isComplete: boolean;
  completionIndex: number; // 분야 완료 시점 (과목 index), 미완료 시 -1
  requiredCourses: TakenCourseType[]; // 분야 완료에 사용된 과목들
  hasLab: boolean; // 실험 이수 여부
  labVerified: boolean; // 실험-강의 선이수/동시수강 조건 충족 여부
}

export interface ScienceRebalanceResult {
  scienceBasic: TakenCourseType[]; // 기초과학으로 인정된 과목
  freeElective: TakenCourseType[]; // 자유선택으로 이동한 과목
  selectedFields: ScienceField[]; // 선택된 3분야
  fieldDetails: Map<ScienceField, FieldCompletionResult>;
}

// ===== Rule Types =====

export type CategoryKey = keyof GradCategoriesType;

export interface CategoryRule {
  key: CategoryKey;
  minCredits: number;
  optional?: boolean;
}

export interface YearRuleSet {
  name: string;
  minTotalCredits: number;
  minGpaForGraduation: number;
  categories: CategoryRule[];
}

// ===== Extended Response =====

export interface GradStatusResponseV2 extends GradStatusResponseType {
  fineGrainedRequirements: FineGrainedRequirement[];
  catalogSelection: GraduationCatalogSelectionSummary;
}
