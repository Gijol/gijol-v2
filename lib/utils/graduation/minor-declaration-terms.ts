import type { MinorDeclarationTerms } from '@lib/types/grad';

export const DECLARATION_TERM_REQUIRED_MINOR_CODES = ['AI', 'IR', 'FE'] as const;

const DECLARATION_TERM_REQUIRED_MINOR_SET = new Set<string>(DECLARATION_TERM_REQUIRED_MINOR_CODES);

function normalizeMinorCode(code?: string): string {
  return String(code ?? '')
    .trim()
    .toUpperCase();
}

export function requiresMinorDeclarationTerm(code?: string): boolean {
  return DECLARATION_TERM_REQUIRED_MINOR_SET.has(normalizeMinorCode(code));
}

export function getDeclarationTermRequiredMinors(selectedMinors: string[] = []): string[] {
  return selectedMinors.map(normalizeMinorCode).filter(requiresMinorDeclarationTerm);
}

/** 복수전공 선언 학기는 부전공과 같은 저장소에 DM_ 접두어로 보관한다. */
export const doubleMajorTermKey = (code: string) => `DM_${normalizeMinorCode(code)}`;

export function pruneMinorDeclarationTerms(
  terms: MinorDeclarationTerms | undefined,
  selectedMinors: string[] = [],
  doubleMajors: string[] = [],
): MinorDeclarationTerms {
  const keys = [...selectedMinors.map(normalizeMinorCode), ...doubleMajors.map(doubleMajorTermKey)];

  return keys.reduce<MinorDeclarationTerms>((acc, key) => {
    const term = terms?.[key];
    const year = Number(term?.year);
    const semester = String(term?.semester ?? '').trim();

    if (Number.isFinite(year) && year > 1900 && semester) {
      acc[key] = { year, semester };
    }

    return acc;
  }, {});
}
