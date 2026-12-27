import JSZip from 'jszip';
import { CERTIFICATE_ROWS, isCreditRow, sumCredits, type CertificateRowKey, type CreditSplit } from './rows';

/** 2026-07 배포 양식. 배경색과 메모가 바뀌지 않도록 시트 XML의 값만 고친다. */
export const OFFICIAL_FORM_PATH = '/templates/graduation_form_2026.xlsx';

export interface OverseasCredit {
  credits: number;
  university: string;
  subjects: string;
  semester: string;
}

export interface CertificateFormInput {
  entryYear: number;
  graduationYear: number;
  /** 2월 졸업은 상반기, 8월 졸업은 하반기 */
  graduationMonth: 2 | 8;
  affiliation: string;
  studentNumber: string;
  name: string;
  contact: string;
  minors: readonly string[];
  doubleMajors: readonly string[];
  advancedMajor: string;
  sums: Record<CertificateRowKey, CreditSplit>;
  summerSession?: OverseasCredit;
  studyAbroad?: OverseasCredit;
}

const ROWS_2018: Partial<Record<CertificateRowKey, number>> = {
  english: 12,
  writing: 13,
  hus: 14,
  ppe: 15,
  humanities: 16,
  software: 17,
  math: 18,
  physics: 19,
  chemistry: 20,
  biology: 21,
  computing: 22,
  freshman: 23,
  majorRequired: 24,
  majorElective: 25,
  minor1Required: 26,
  minor1Elective: 27,
  minor2Required: 28,
  minor2Elective: 29,
  minor3Required: 30,
  minor3Elective: 31,
  double1Required: 32,
  double1Elective: 33,
  double2Required: 34,
  double2Elective: 35,
  thesis: 36,
  economy: 37,
  common: 38,
  humanitiesExtra: 39,
  languageExtra: 40,
  scienceExtra: 41,
  otherMajor: 42,
  graduate: 43,
  arts: 45,
  sports: 46,
  colloquium: 47,
};

/** 2021학번부터의 시트는 24행에 GIST전공탐색이 끼어 그 아래가 한 줄씩 밀린다. */
export function formLayout(entryYear: number) {
  const after2021 = entryYear >= 2021;
  const shift = (row: number) => (after2021 && row >= 24 ? row + 1 : row);
  const rows = Object.fromEntries(Object.entries(ROWS_2018).map(([key, row]) => [key, shift(row)])) as Partial<
    Record<CertificateRowKey, number>
  >;
  if (after2021) rows.exploration = 24;
  return { sheet: after2021 ? 2 : 3, rows, total: shift(44), text: shift };
}

const escapeXml = (value: string) =>
  value
    // XML 1.0에서 허용하지 않는 제어 문자는 파일을 깨뜨리므로 지운다.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const halfOf = (month: 2 | 8) => (month === 2 ? '상반기' : '하반기');

const overseas = (title: string, value?: OverseasCredit) =>
  value && value.credits > 0
    ? ` * ${title} 이수(인정) 교과목 및 학점: ${value.credits}학점 (파견대학명: ${value.university} / 교과목명: ${value.subjects} / 파견학기: ${value.semester})`
    : undefined;

export async function buildOfficialForm(template: ArrayBuffer | Uint8Array, input: CertificateFormInput) {
  if (input.entryYear < 2018) throw new Error('2018학번부터 작성할 수 있어요.');
  const zip = await JSZip.loadAsync(template);
  const { sheet, rows, total, text } = formLayout(input.entryYear);
  let xml = await zip.file(`xl/worksheets/sheet${sheet}.xml`)!.async('string');

  const put = (ref: string, body: string, type = '') => {
    const cell = new RegExp(`<c r="${ref}"((?: s="\\d+")?)(?: t="\\w+")?(?:/>|>[\\s\\S]*?</c>)`);
    if (!cell.test(xml)) throw new Error(`양식에서 ${ref} 칸을 찾지 못했어요.`);
    xml = xml.replace(cell, (_, style: string) => `<c r="${ref}"${style}${type}>${body}</c>`);
  };
  const putText = (ref: string, value?: string) => {
    if (value) put(ref, `<is><t xml:space="preserve">${escapeXml(value)}</t></is>`, ' t="inlineStr"');
  };

  const { graduationYear: year, graduationMonth: month } = input;
  putText('B2', `${year}년도 ${halfOf(month)}(${month}월) 졸업신청 및 졸업 이수요건 확인서`);
  putText('D4', input.affiliation);
  putText(
    'D5',
    ` *(부전공: ${input.minors.join(', ') || '없음'} / 복수전공: ${input.doubleMajors.join(', ') || '없음'} / 심화전공: ${input.advancedMajor || '없음'})`,
  );
  putText('D6', input.studentNumber);
  putText('D7', input.name);
  putText('D8', input.contact);
  input.minors.slice(0, 3).forEach((name, i) => putText(`E${text(26 + i * 2)}`, name));
  input.doubleMajors.slice(0, 2).forEach((name, i) => putText(`E${text(32 + i * 2)}`, name));
  putText(`B${text(50)}`, overseas('해외대학 여름학기 파견', input.summerSession));
  putText(`B${text(51)}`, overseas('Study Abroad Program', input.studyAbroad));
  putText(
    `B${text(53)}`,
    `${year}년 ${month}월 졸업예정자 학사학위수여요건을 확인하고, '${year}년도 ${halfOf(month)} 졸업신청 및 졸업 이수요건 확인서'를 제출합니다.`,
  );

  CERTIFICATE_ROWS.forEach(({ key, group }) => {
    const row = rows[key];
    const sum = input.sums[key];
    // 해당자만 쓰는 부전공·복수전공 칸은 값이 없으면 비워 둔다.
    if (!row || (group === 'program' && sum.total === 0)) return;
    put(`G${row}`, `<v>${sum.completed}</v>`);
    put(`H${row}`, `<v>${sum.inProgress}</v>`);
    put(`I${row}`, `<f>G${row}+H${row}</f><v>${sum.total}</v>`);
  });

  const credits = sumCredits(input.sums);
  const last = Math.max(...CERTIFICATE_ROWS.filter(({ key }) => isCreditRow(key)).map(({ key }) => rows[key] ?? 0));
  put(`G${total}`, `<f>SUM(G12:G${last})</f><v>${credits.completed}</v>`);
  put(`H${total}`, `<f>SUM(H12:H${last})</f><v>${credits.inProgress}</v>`);
  put(`I${total}`, `<f>G${total}+H${total}</f><v>${credits.total}</v>`);

  // 받는 사람이 열었을 때 본인 학번의 시트가 바로 보이게 한다.
  for (const index of [1, 2, 3, 4]) {
    const file = `xl/worksheets/sheet${index}.xml`;
    const source = index === sheet ? xml : await zip.file(file)!.async('string');
    const cleared = source.replace(/ tabSelected="1"/g, '');
    zip.file(file, index === sheet ? cleared.replace('<sheetView ', '<sheetView tabSelected="1" ') : cleared);
  }
  const workbook = await zip.file('xl/workbook.xml')!.async('string');
  zip.file(
    'xl/workbook.xml',
    workbook
      .replace(/(<workbookView [^>]*?) activeTab="\d+"/, '$1')
      .replace('<workbookView ', `<workbookView activeTab="${sheet - 1}" `)
      .replace(/ fullCalcOnLoad="\d"/, '')
      .replace('<calcPr ', '<calcPr fullCalcOnLoad="1" '),
  );
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

export const officialFormName = (input: Pick<CertificateFormInput, 'graduationYear' | 'graduationMonth'>) =>
  `${input.graduationYear}-${String(input.graduationMonth).padStart(2, '0')}_졸업이수요건확인서.xlsx`;
