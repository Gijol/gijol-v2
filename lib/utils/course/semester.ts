const SEMESTERS = [
  { name: '1학기', regular: true, aliases: ['1', '봄', '봄학기', 'spring'] },
  { name: '여름학기', regular: false, aliases: ['여름', '하계', '3', 'summer'] },
  { name: '2학기', regular: true, aliases: ['2', '가을', '가을학기', 'fall', 'autumn'] },
  { name: '겨울학기', regular: false, aliases: ['겨울', '동계', '4', 'winter'] },
] as const;

export const SEMESTER_NAMES = SEMESTERS.map(({ name }) => name);

const find = (value: unknown) => {
  const text = String(value ?? '')
    .replace(/\s/g, '')
    .toLowerCase();
  return SEMESTERS.find(({ name, aliases }) => name === text || (aliases as readonly string[]).includes(text));
};

/** 같은 학기가 ‘1’과 ‘1학기’로 갈라지지 않게 이름을 하나로 맞춘다. 모르는 값은 그대로 둔다. */
export const normalizeSemester = (value: unknown): string => find(value)?.name ?? String(value ?? '').trim();

/** 계절학기는 다닌 학기 수에 넣지 않는다. */
export const isRegularSemester = (value: unknown): boolean => find(value)?.regular ?? false;

/** 한 해 안에서의 순서. 모르는 값은 0이다. */
export const semesterOrder = (value: unknown): number => {
  const semester = find(value);
  return semester ? SEMESTERS.indexOf(semester) + 1 : 0;
};
