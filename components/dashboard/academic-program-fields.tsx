'use client';

import { Checkbox } from '@components/ui/checkbox';
import { Input } from '@components/ui/input';
import { Label } from '@components/ui/label';
import { MultiSelect } from '@components/ui/multi-select';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@components/ui/select';
import { DOUBLE_MAJOR_OPTIONS, MAJOR_OPTIONS, MINOR_OPTIONS } from '@const/major-minor-options';
import type { MinorDeclarationTerms } from '@lib/types/grad';
import { pruneMinorDeclarationTerms } from '@utils/graduation/minor-declaration-terms';
import { MinorDeclarationTermFields } from './minor-declaration-term-fields';

export interface AcademicPrograms {
  entryYear: number;
  major: string;
  minors: string[];
  doubleMajors: string[];
  advancedMajor: boolean;
  terms: MinorDeclarationTerms;
}

export const EMPTY_PROGRAMS: AcademicPrograms = {
  entryYear: 2020,
  major: '',
  minors: [],
  doubleMajors: [],
  advancedMajor: false,
  terms: {},
};

/** 저장 직전에 고르지 않은 프로그램의 선언 학기를 버리고 요청 형태로 바꾼다. */
export function toProgramPayload(programs: AcademicPrograms) {
  const doubleMajors = programs.doubleMajors.filter((code) => code !== programs.major);
  return {
    userMinors: programs.minors,
    doubleMajors,
    advancedMajor: programs.advancedMajor,
    minorDeclarationTerms: pruneMinorDeclarationTerms(programs.terms, programs.minors, doubleMajors),
  };
}

export function AcademicProgramFields({
  value,
  onChange,
  idPrefix,
  portalled = true,
}: {
  value: AcademicPrograms;
  onChange: (value: AcademicPrograms) => void;
  idPrefix: string;
  portalled?: boolean;
}) {
  const patch = (next: Partial<AcademicPrograms>) => onChange({ ...value, ...next });
  const yearSupported = value.entryYear >= 2018;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-year`}>입학년도</Label>
          <Input
            id={`${idPrefix}-year`}
            type="number"
            inputMode="numeric"
            value={value.entryYear || ''}
            min={2018}
            max={new Date().getFullYear()}
            aria-invalid={!yearSupported}
            aria-describedby={yearSupported ? undefined : `${idPrefix}-year-help`}
            className="tabular-nums"
            onChange={(event) => patch({ entryYear: Number(event.target.value) })}
          />
          {!yearSupported && (
            <p id={`${idPrefix}-year-help`} className="text-destructive text-sm">
              2018학번부터 확인할 수 있어요.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-major`}>주전공</Label>
          <Select value={value.major} onValueChange={(major) => patch({ major })}>
            <SelectTrigger id={`${idPrefix}-major`} className="w-full">
              <SelectValue placeholder="주전공 선택" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {MAJOR_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <label
            htmlFor={`${idPrefix}-advanced`}
            className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-slate-700"
          >
            <Checkbox
              id={`${idPrefix}-advanced`}
              checked={value.advancedMajor}
              onCheckedChange={(checked) => patch({ advancedMajor: checked === true })}
            />
            심화전공
          </label>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-minors`}>부전공</Label>
          <MultiSelect
            id={`${idPrefix}-minors`}
            options={MINOR_OPTIONS}
            selected={value.minors}
            onChange={(minors) => patch({ minors })}
            placeholder="없음"
            searchPlaceholder="학과나 세부 분야 검색…"
            optionName="부전공"
            ariaLabel="부전공 선택"
            portalled={portalled}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-double`}>복수전공</Label>
          <MultiSelect
            id={`${idPrefix}-double`}
            options={DOUBLE_MAJOR_OPTIONS.filter((option) => option.value !== value.major)}
            selected={value.doubleMajors.filter((code) => code !== value.major)}
            onChange={(doubleMajors) => patch({ doubleMajors })}
            placeholder="없음"
            optionName="복수전공"
            ariaLabel="복수전공 선택"
            portalled={portalled}
          />
        </div>
      </div>

      <MinorDeclarationTermFields
        selectedMinors={value.minors}
        doubleMajors={value.doubleMajors.filter((code) => code !== value.major)}
        terms={value.terms}
        onChange={(terms) => patch({ terms })}
      />
    </div>
  );
}
