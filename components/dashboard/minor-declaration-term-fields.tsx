'use client';

import type { MinorDeclarationTerms } from '@lib/types/grad';
import { Input } from '@components/ui/input';
import { Label } from '@components/ui/label';
import { NativeSelect } from '@components/ui/native-select';
import { MAJOR_OPTIONS, MINOR_OPTIONS } from '@const/major-minor-options';
import { doubleMajorTermKey, requiresMinorDeclarationTerm } from '@utils/graduation/minor-declaration-terms';

interface MinorDeclarationTermFieldsProps {
  selectedMinors: string[];
  doubleMajors?: string[];
  terms: MinorDeclarationTerms;
  onChange: (terms: MinorDeclarationTerms) => void;
}

const labelOf = (options: { value: string; label: string }[], code: string) =>
  options.find((option) => option.value === code)?.label ?? code;

export function MinorDeclarationTermFields({
  selectedMinors,
  doubleMajors = [],
  terms,
  onChange,
}: MinorDeclarationTermFieldsProps) {
  const programs = [
    ...selectedMinors.map((code) => ({
      key: code,
      label: `${labelOf(MINOR_OPTIONS, code)} 부전공`,
      required: requiresMinorDeclarationTerm(code),
      note: code === 'FE' ? '2025-1학기부터 새로 선언할 수 없어요.' : undefined,
    })),
    ...doubleMajors.map((code) => ({
      key: doubleMajorTermKey(code),
      label: `${labelOf(MAJOR_OPTIONS, code)} 복수전공`,
      required: false,
      note: undefined,
    })),
  ];

  if (programs.length === 0) return null;

  const updateTerm = (key: string, term?: { year: number; semester: string }) => {
    const next = { ...terms };
    if (term) next[key] = term;
    else delete next[key];
    onChange(next);
  };

  return (
    <fieldset className="min-w-0">
      <legend className="font-bold">선언 학기</legend>
      <p className="text-muted-foreground text-sm">선언한 해의 학사편람으로 확인해요.</p>
      <ul className="border-border divide-border mt-3 divide-y border-y">
        {programs.map(({ key, label, required, note }) => {
          const term = terms[key];
          const missing = required && !term;
          return (
            <li key={key} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p>{label}</p>
                {(missing || note) && (
                  <p className="text-muted-foreground text-sm">
                    {note} {missing && <span className="pen-mark">연도와 학기를 넣어 주세요.</span>}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                <div>
                  <Label htmlFor={`declaration-year-${key}`} className="sr-only">
                    선언 연도
                  </Label>
                  <Input
                    id={`declaration-year-${key}`}
                    type="number"
                    inputMode="numeric"
                    min={2010}
                    max={new Date().getFullYear() + 1}
                    value={term?.year ?? ''}
                    placeholder="연도"
                    className="w-24 tabular-nums"
                    onChange={(event) => {
                      const year = Number(event.target.value);
                      updateTerm(key, year ? { year, semester: term?.semester ?? '1' } : undefined);
                    }}
                  />
                </div>
                <NativeSelect
                  aria-label={`${label} 선언 학기`}
                  className="w-28"
                  value={term?.semester ?? '1'}
                  disabled={!term?.year}
                  onChange={(event) => term?.year && updateTerm(key, { year: term.year, semester: event.target.value })}
                >
                  <option value="1">1학기</option>
                  <option value="2">2학기</option>
                </NativeSelect>
              </div>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
