import type { CreditRecognition } from '@features/graduation/domain/credit-recognition';
import type { GraduationCatalogSelectionSummary } from '@features/graduation/domain/types';

export interface TakenCourseType {
  year: number;
  semester: string; // e.g. '봄', '가을', '여름학기' 등
  courseType: string; // 학교 엑셀에서 내려오는 '이수구분' 텍스트
  courseName: string;
  courseCode: string;
  creditRecognition?: CreditRecognition;
  credit: number;
  grade?: string;
  gradeStatus?: 'official' | 'in_progress' | 'provisional';
  gradeStatusReason?: string;
}

export interface UserTakenCourseListType {
  takenCourses: Array<TakenCourseType>;
}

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
  graduationCategory: GradCategoriesType; // default는 2020년도
  totalCredits: number;
  earnedCredits?: number;
  /** 성적 미확정 과목의 학점. totalCredits에 포함되어 있다. */
  inProgressCredits?: number;
  overallStatus: GraduationOverallStatus;
  totalSatisfied: boolean;
  catalogSelection?: GraduationCatalogSelectionSummary;
}

export type GraduationOverallStatus = 'satisfied' | 'unsatisfied' | 'needs_review';

export interface AcademicTerm {
  year: number;
  semester: string;
}

export type MinorDeclarationTerms = Record<string, AcademicTerm | undefined>;

// 프론트에서 API로 보낼 때 쓸 Request Body
export interface GradStatusRequestBody {
  entryYear: number; // 2018, 2019, 2020, 2021, ...
  takenCourses: TakenCourseType[];
  // TODO: 필요하면 여기 GPA, 재학학기 수, 전공/부전공 정보 등을 추가
  userMajor?: string; // 전공 prefix, e.g. 'EC', 'MC' 등
  userMinors?: string[]; // 부전공 prefix 리스트
  minorDeclarationTerms?: MinorDeclarationTerms; // 복수전공은 DM_EC 형태의 키를 쓴다
  doubleMajors?: string[];
  advancedMajor?: boolean;
}

// extractOverallStatus에서 쓰는 타입
export interface GradOverallStatusType {
  categoriesArr: { domain: string; status: SingleCategoryType }[];
  totalCredits: number;
  totalPercentage: number;
  minDomain: string;
  minDomainPercentage: number;
  domains: { title: string; percentage: number; satisfied: boolean }[];
}

export interface GraduationPropType extends GradOverallStatusType {
  numbers: number;
}
