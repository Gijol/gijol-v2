/** @jest-environment node */
import { readFileSync } from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import { buildOfficialForm, formLayout } from '@features/certificate/official-form';
import { rowsFor, sumByRow, sumCredits, type CertificateAllocation } from '@features/certificate/rows';
import { uploadAndEvaluate } from '@features/graduation/usecases/uploadAndEvaluate';

const template = readFileSync(path.join(process.cwd(), 'public/templates/graduation_form_2026.xlsx'));

const course = (courseCode: string, credit: number, grade = 'A0', courseName = courseCode, year = 2023) => ({
  courseCode,
  credit,
  grade,
  courseName,
  year,
  semester: '1',
  courseType: '',
});

async function allocate(courses: ReturnType<typeof course>[], options = {}) {
  const result = await uploadAndEvaluate({ takenCourses: courses }, { entryYear: 2020, userMajor: 'EC', ...options });
  return result.data!.certificateAllocation;
}
const rowOf = (allocations: CertificateAllocation[], code: string) =>
  allocations.filter((a) => a.courseCode === code).map((a) => [a.row, a.amount]);

describe('졸업 이수요건 확인서 자동 배정', () => {
  it('필수를 먼저 채우고 넘친 과목을 자유선택으로 보낸다', async () => {
    const result = await allocate([
      course('GS1601', 2),
      course('GS2652', 2),
      course('GS1513', 3),
      course('GS1001', 3),
      course('GS2001', 3),
      course('GS2004', 3, 'A0', 'GS2004', 2024),
      course('GS1401', 3),
      course('EC3102', 4),
      course('EC2202', 3),
      course('BS2204', 3),
      course('UC0901', 1),
    ]);
    expect(rowOf(result, 'GS1601')).toEqual([['english', 2]]);
    expect(rowOf(result, 'GS1513')).toEqual([['writing', 3]]);
    expect(rowOf(result, 'GS2004')).toEqual([['scienceExtra', 3]]);
    expect(rowOf(result, 'GS1401')).toEqual([['computing', 3]]);
    expect(rowOf(result, 'EC3102')).toEqual([['majorRequired', 4]]);
    expect(rowOf(result, 'EC2202')).toEqual([['majorElective', 3]]);
    expect(rowOf(result, 'BS2204')).toEqual([['otherMajor', 3]]);
    expect(sumCredits(sumByRow(result)).total).toBe(30);
  });

  it('성적이 없는 과목은 이수가능 칸에 적는다', async () => {
    const result = await allocate([course('EC9102', 3, ''), course('EC9103', 3)]);
    expect(sumByRow(result).thesis).toEqual({ completed: 3, inProgress: 3, total: 6 });
  });

  it('부전공 과목은 타전공이 아니라 부전공 줄에 적는다', async () => {
    const result = await allocate([course('PS2101', 3), course('PS3103', 3)], { userMinors: ['PS'] });
    expect(result.length).toBe(2);
    expect(result.every((a) => a.row.startsWith('minor1'))).toBe(true);
  });

  it('전공 42학점을 넘긴 학점은 전공선택에서 뺀다', async () => {
    const electives = Array.from({ length: 14 }, (_, i) => course(`EC42${i + 10}`, 3));
    const sums = sumByRow(await allocate([course('EC3102', 4), ...electives]));
    expect(sums.majorRequired.total + sums.majorElective.total).toBe(42);
    expect(sums.majorRequired.total).toBe(4);
    expect(sums.excluded.total).toBe(4);
  });

  it('대학원 과목은 전공이 아니라 대학원 교과목으로 적는다', async () => {
    expect(rowOf(await allocate([course('EC5101', 3)]), 'EC5101')).toEqual([['graduate', 3]]);
  });

  it('배정한 학점의 합은 입력한 학점의 합과 같다', async () => {
    const input = [
      ...Array.from({ length: 14 }, (_, i) => course(`HS26${i + 10}`, 3)),
      ...['GS1101', 'GS1201', 'GS1302'].map((c) => course(c, 3)),
      course('GS0700', 3),
    ];
    const allocated = (await allocate(input)).reduce((sum, a) => sum + a.amount, 0);
    expect(allocated).toBe(input.reduce((sum, c) => sum + c.credit, 0));
  });
});

describe('공식 양식 내보내기', () => {
  const allocation = (
    row: CertificateAllocation['row'],
    amount: number,
    inProgress = false,
  ): CertificateAllocation => ({
    id: row,
    courseCode: '',
    courseName: '',
    year: 0,
    semester: '',
    amount,
    inProgress,
    row,
  });
  const input = (entryYear: number) => ({
    entryYear,
    graduationYear: 2027,
    graduationMonth: 8 as const,
    affiliation: '전기전자컴퓨터공학과',
    studentNumber: '20200000',
    name: '홍길동 & <가명>',
    contact: '',
    minors: ['물리'],
    doubleMajors: [],
    advancedMajor: '',
    sums: sumByRow([
      allocation('english', 4),
      allocation('majorElective', 30),
      allocation('majorElective', 6, true),
      allocation('minor1Required', 9),
      allocation('graduate', 3),
      allocation('arts', 2),
      allocation('excluded', 5),
    ]),
  });

  it.each([2020, 2021])('%i학번 시트의 이름표와 숫자 칸이 어긋나지 않는다', async (entryYear) => {
    const bytes = await buildOfficialForm(template, input(entryYear));
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(Buffer.from(bytes) as unknown as ArrayBuffer);
    const { rows, total } = formLayout(entryYear);
    const sheet = workbook.worksheets[entryYear >= 2021 ? 1 : 2];
    const text = (ref: string) => sheet.getCell(ref).text.replace(/\s/g, '');

    expect(text(`D${rows.thesis}`)).toBe('학사논문연구');
    expect(text(`D${rows.graduate}`)).toBe('대학원교과목');
    expect(text(`D${rows.colloquium}`)).toBe('GIST대학콜로퀴움');
    expect(text(`B${total}`)).toBe('계');
    expect(text(`D${rows.minor1Required}`)).toBe('전공필수');
    expect(rows.exploration ? text(`D${rows.exploration}`) : null).toBe(entryYear >= 2021 ? 'GIST전공탐색' : null);

    expect(sheet.getCell('D7').text).toBe('홍길동 & <가명>');
    expect(sheet.getCell(`G${rows.majorElective}`).value).toBe(30);
    expect(sheet.getCell(`H${rows.majorElective}`).value).toBe(6);
    // 무학점과 제외 학점은 합계에 들어가지 않는다.
    expect(sheet.getCell(`I${total}`).result).toBe(52);
    expect(text(`E${rows.minor1Required}`)).toBe('물리');
  });

  it('학번과 고른 프로그램 수에 맞는 줄만 보여준다', () => {
    const keys = rowsFor({ entryYear: 2020, minors: 1, doubleMajors: 0 }).map((r) => r.key);
    expect(keys).toContain('minor1Required');
    expect(keys).not.toContain('minor2Required');
    expect(keys).not.toContain('double1Required');
    expect(keys).not.toContain('exploration');
  });
});
