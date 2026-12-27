import { getMajorOptions, getMinorOptions } from '@features/graduation/domain/rule-catalog/academic-programs';

export const MAJOR_OPTIONS = getMajorOptions();
export const MINOR_OPTIONS = getMinorOptions();

/** 2026 학사편람 p.16: 반도체공학과는 복수전공 대상이 아니다. */
export const DOUBLE_MAJOR_OPTIONS = MAJOR_OPTIONS.filter((option) => !['NONE', 'SE'].includes(option.value));
