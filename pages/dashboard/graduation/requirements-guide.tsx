import { useEffect, useState, type ReactNode } from 'react';
import { NextSeo } from 'next-seo';
import { dashboardLayout } from '@/components/layouts/dashboard-runtime';
import { HandbookLink } from '@/components/dashboard/handbook-link';
import { DashboardPageShell, PageHeader } from '@/components/dashboard/page-shell';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { useGraduationStore } from '@/lib/stores/useGraduationStore';

type ProgramGuide = {
  code: string;
  label: string;
  credits: number;
  rules: { label: string; count: number; codes: string[] }[];
  page: number;
};
type YearGuide = {
  year: number;
  total: number;
  gpa: number;
  language: number;
  humanities: number;
  arts: number;
  sports: number;
  majors: ProgramGuide[];
  minors: ProgramGuide[];
};
type Props = { years: YearGuide[] };

function Row({ name, amount, page, children }: { name: string; amount: string; page?: number; children?: ReactNode }) {
  return (
    <div className="grid gap-x-6 gap-y-1 px-2 py-4 sm:grid-cols-[9rem_10rem_minmax(0,1fr)]">
      <dt className="font-bold">{name}</dt>
      <dd>{amount}</dd>
      <dd className="text-pretty">
        {children} {page && <HandbookLink page={page} />}
      </dd>
    </div>
  );
}

type Rule = ProgramGuide['rules'][number];

/** 과목번호는 아래 줄에 나오므로 이름에서는 뺀다. */
const ruleName = ({ label, codes }: Rule) =>
  codes
    .reduce((name, code) => name.replaceAll(code, ''), label)
    .replace(/\(\s*(?:[,/·]\s*)*\)/g, '')
    .trim();

/** 이름이 같고 적힌 과목을 모두 들어야 하는 줄은 하나로 합친다. */
function mergeRules(rules: ProgramGuide['rules']) {
  const merged: Rule[] = [];
  rules.forEach((rule) => {
    const label = ruleName(rule);
    const takesAll = ({ count, codes }: Rule) => count === codes.length;
    const same = merged.find((item) => item.label === label && takesAll(item) && takesAll(rule));
    if (same) {
      same.codes = [...same.codes, ...rule.codes];
      same.count = same.codes.length;
    } else {
      merged.push({ ...rule, label });
    }
  });
  return merged;
}

function Rules({ rules }: { rules: ProgramGuide['rules'] }) {
  return (
    <ul className="space-y-1.5">
      {mergeRules(rules).map(({ label, count, codes }, index) => (
        <li key={index}>
          {/택\s*\d|\d\s*과목/.test(label) ? label : `${label}, ${count}과목`}
          <span className="text-muted-foreground block text-sm">{codes.join(', ')}</span>
        </li>
      ))}
    </ul>
  );
}

export default function RequirementsGuidePage({ years }: Props) {
  const stored = useGraduationStore();
  const [entryYear, setEntryYear] = useState(2026);
  const [programCode, setProgramCode] = useState('EC');
  const current = years.find((y) => y.year === entryYear)!;
  const major = current.majors.find((p) => p.code === programCode)!;
  const since2021 = entryYear >= 2021;
  const commonPage = since2021 ? 33 : 34;

  // 성적표를 올린 학생에게는 자기 학번과 전공을 먼저 보여준다.
  useEffect(() => {
    if (stored.entryYear && years.some((y) => y.year === stored.entryYear)) setEntryYear(stored.entryYear);
    if (years[0].majors.some((p) => p.code === stored.userMajor)) setProgramCode(stored.userMajor);
  }, [stored.entryYear, stored.userMajor, years]);

  return (
    <DashboardPageShell>
      <NextSeo title="졸업요건 안내" noindex />
      <PageHeader
        title="졸업요건 안내"
        actions={
          <Button asChild variant="link" className="-mx-3 px-3">
            <a href="/academic-manual/2026.pdf" target="_blank" rel="noreferrer">
              2026 학사편람 원문
            </a>
          </Button>
        }
      />
      <div className="mb-8 flex flex-wrap gap-4">
        <div className="w-36 space-y-2">
          <Label htmlFor="guide-year">입학년도</Label>
          <NativeSelect id="guide-year" value={entryYear} onChange={(e) => setEntryYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y.year} value={y.year}>
                {y.year}학번
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="w-64 max-w-full space-y-2">
          <Label htmlFor="guide-major">주전공</Label>
          <NativeSelect id="guide-major" value={programCode} onChange={(e) => setProgramCode(e.target.value)}>
            {current.majors.map((p) => (
              <option key={p.code} value={p.code}>
                {p.label}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      <div className="space-y-12">
        <section aria-labelledby="common-guide">
          <h2 id="common-guide" className="mb-3 text-lg font-bold">
            공통 요건
          </h2>
          <dl className="border-border divide-border divide-y border-y">
            <Row name="총학점" amount={`${current.total}학점`} page={commonPage}>
              교과 124학점과 학사논문연구 I, II 6학점을 포함해요. 평균 평점은 {current.gpa.toFixed(1)} 이상이어야 해요.
            </Row>
            <Row name="언어의 기초" amount={`${current.language}학점`} page={18}>
              영어 I, II와 글쓰기 1과목
            </Row>
            <Row name="기초과학" amount="17~18학점" page={18}>
              미적분학, 수학 선택 1과목, 기초과학 3분야. 컴퓨터 프로그래밍을 넣으면 17학점, 빼면 18학점이에요. 실험은
              강의와 같은 학기나 그 뒤에 들어요.
              {entryYear >= 2026 && ' 확률과 통계(GS2008/MM2701)도 수학 선택으로 인정해요.'}
            </Row>
            <Row name="인문사회" amount={`${current.humanities}학점`} page={19}>
              HUS와 PPE를 6학점 이상씩 들어요. 졸업학점으로는 36학점까지 인정해요.
            </Row>
            <Row name="예술과 체육" amount={`예술 ${current.arts}, 체육 ${current.sports}학기`} page={commonPage}>
              한 학기에 여러 과목을 들어도 한 학기로 세요.
            </Row>
            <Row name="그 밖의 필수" amount={since2021 ? '4가지' : '3가지'} page={commonPage}>
              GIST 새내기, 과학기술과 경제, 콜로퀴움 2학기
              {since2021 && ', 전공탐색(UC0902). 반도체공학과는 전공탐색을 면제하고 콜로퀴움 기준이 달라요'}. SW기초와
              코딩은 컴퓨터 프로그래밍을 들으면 면제돼요.
            </Row>
          </dl>
          {entryYear >= 2026 && (
            <p className="text-muted-foreground mt-3 px-2 text-sm">
              글쓰기는 2026학년도부터 3학점까지만 인정해요. 2025학년도까지 들은 글쓰기는 경과조치를 확인하세요.{' '}
              <HandbookLink page={19} />
            </p>
          )}
        </section>

        <section aria-labelledby="major-guide">
          <h2 id="major-guide" className="mb-3 text-lg font-bold">
            {major.label} 전공
          </h2>
          <dl className="border-border divide-border divide-y border-y">
            <Row name="전공 학점" amount={`${major.credits}학점`} page={major.page}>
              졸업학점으로는 42학점까지 인정해요. 심화전공과 복수전공은 기준이 달라요.
            </Row>
            <div className="grid gap-x-6 gap-y-1 px-2 py-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
              <dt className="font-bold">전공필수</dt>
              <dd>
                {major.rules.length > 0 ? (
                  <Rules rules={major.rules} />
                ) : major.code === 'AI' ? (
                  '따로 정한 필수 과목이 없어요.'
                ) : (
                  '담당부서에 확인하세요.'
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="minor-guide">
          <h2 id="minor-guide" className="text-lg font-bold">
            부전공
          </h2>
          <p className="mt-1 mb-3 text-pretty">
            선언한 뒤 정규 학기를 한 번 이상 다녀야 해요. 2천번대 과목은 분야마다 인정 기준이 달라요.{' '}
            <HandbookLink page={27} />
          </p>
          <div className="border-border divide-border divide-y border-y">
            {current.minors.map((p) => (
              <details key={p.code}>
                <summary className="hover:bg-muted min-h-12 px-2 py-3 transition-colors">
                  <span className="font-bold">{p.label}</span>
                  <span className="text-muted-foreground ml-2 text-sm">{p.credits}학점</span>
                </summary>
                <div className="space-y-2 px-2 pt-1 pb-5 text-pretty sm:pl-7">
                  <Rules rules={p.rules} />
                  {p.code === 'EC' && (
                    <p>
                      EC 2천번대 6학점과 3, 4천번대 12학점. 2023학번부터는 A+~D0 성적을 받은 과목만 최소 학점에 넣어요.
                    </p>
                  )}
                  {p.code === 'MA' && (
                    <p>전공필수 2과목과 MA 3, 4천번대 3과목을 포함해요. 2천번대는 전공필수만 인정해요.</p>
                  )}
                  {p.code === 'MC' && <p>2천번대는 전공필수만 인정해요.</p>}
                  {p.code === 'EV' && <p>실험을 뺀 전공필수 3과목(환경·에너지공학 포함). 2천번대는 인정하지 않아요.</p>}
                  {p.code === 'BS' && <p>강의 2과목과 실험 1과목. 유기화학 I(BS2101)은 빼요.</p>}
                  {p.code === 'MM' && (
                    <p>
                      기초과학에 쓴 과목은 빼요.{' '}
                      {entryYear >= 2026
                        ? '필수 4과목(12학점) + MM 3·4천번대 선택 6학점.'
                        : `필수 4과목(12학점) + 선택 ${entryYear >= 2021 ? 6 : 3}학점.`}
                      {entryYear < 2026 && (
                        <span className="mt-2 block">
                          GS2003을 이미 들었다면 기초교육 제외 필수 3과목(9학점)과 선택 {entryYear >= 2021 ? 9 : 6}
                          학점을 확인하세요. 결합 과목 경과조치는 2024 편람 PDF 25쪽을 따라요.
                        </span>
                      )}
                    </p>
                  )}
                  {p.code === 'AI' && (
                    <p>
                      2025-2 이후에 선언했다면 필수과목이 없어요. 그 전에 선언했다면 A, B에서 1과목씩 들어야 하고,
                      2024-2 이전 선언자는 2024년까지 들은 예전 프로젝트와 콜로퀴움도 인정해요. AI4020은 EC4209와 같은
                      필수 A 과목이에요.
                    </p>
                  )}
                  {p.code === 'IR' && (
                    <p>
                      2026-1부터 필수과목 없이 15학점이에요. 지정 AI 과목은 4과목까지, AI2601과 AI3601도 인정해요. 그
                      전에 선언했다면 이미 들은 과목의 인정 여부를 담당부서에 확인하세요.
                    </p>
                  )}
                  {p.code === 'FE' && (
                    <p>
                      2025-1학기부터 새로 선언할 수 없어요. 이미 선언한 학생의 기준이에요. <HandbookLink page={15} />
                    </p>
                  )}
                  {['MD', 'FE'].includes(p.code) && <p>해당 교과과정에서 5과목 이상 들어요.</p>}
                  {p.code.startsWith('LH_') && (
                    <p>
                      {entryYear <= 2020
                        ? '예전 체계(단일 15학점, 연계 18학점)와 바뀐 체계(18학점) 중 하나를 골라야 해서 교학팀 확인이 필요해요.'
                        : '바뀐 이수체계도에 따라 18학점 이상 들어요.'}{' '}
                      인문사회 과목으로도 세고 부전공 요건으로도 세요.
                    </p>
                  )}
                  <HandbookLink page={p.page} />
                </div>
              </details>
            ))}
          </div>
        </section>

        <section aria-labelledby="manual-check">
          <h2 id="manual-check" className="text-lg font-bold">
            직접 확인할 것
          </h2>
          <p className="mt-1 max-w-[70ch] text-pretty">
            타대학 인정학점의 영역, 외국인 SW 대체과목, 심화전공과 복수전공, 예전 인문사회 체계와 지능로봇 경과조치는
            사람마다 달라서 교학팀 확인이 필요해요.
          </p>
        </section>
      </div>
    </DashboardPageShell>
  );
}

RequirementsGuidePage.getLayout = dashboardLayout;

export async function getStaticProps() {
  const { getBasicRequirementCatalog } = await import('@/features/graduation/domain/rule-catalog/basic-requirements');
  const { MAJOR_PROGRAMS, MINOR_PROGRAMS } =
    await import('@/features/graduation/domain/rule-catalog/academic-programs');
  const {
    getMajorCreditRequirement,
    getMinorCreditRequirement,
    getMajorMandatoryRulesForContext,
    getMinorMandatoryRulesForContext,
  } = await import('@/features/graduation/domain/rule-catalog/major-minor-requirements');
  const years = Array.from({ length: 9 }, (_, i) => 2018 + i).map((year) => {
    const basic = getBasicRequirementCatalog(year);
    const project =
      (minor: boolean) => (program: (typeof MAJOR_PROGRAMS)[number] | (typeof MINOR_PROGRAMS)[number]) => {
        const credit = minor
          ? getMinorCreditRequirement(program.canonicalCode, year)
          : getMajorCreditRequirement(year, program.canonicalCode);
        const rules = (minor ? getMinorMandatoryRulesForContext : getMajorMandatoryRulesForContext)(
          program.canonicalCode,
          { entryYear: year },
        );
        return {
          code: program.canonicalCode,
          label: program.label,
          credits: credit.requiredCredits,
          page: rules[0]?.sourceRefs[0]?.page ?? credit.sourceRefs[0]?.page ?? 27,
          rules: rules.map((r) => ({ label: r.label, count: r.requiredCount, codes: [...r.courses] })),
        };
      };
    return {
      year,
      total: basic.totalCredits.requiredCredits,
      gpa: basic.minGpaForGraduation,
      language: basic.language.totalCredits.requiredCredits,
      humanities: basic.humanities.totalCredits.requiredCredits,
      arts: basic.artsSports.arts.requiredCount,
      sports: basic.artsSports.sports.requiredCount,
      majors: MAJOR_PROGRAMS.filter((p) => !('selectable' in p) || p.selectable !== false).map(project(false)),
      minors: MINOR_PROGRAMS.filter((p) => !('selectable' in p) || p.selectable !== false).map(project(true)),
    };
  });
  return { props: { years } };
}
