import Head from 'next/head';
import Link from 'next/link';
import { NextSeo, OrganizationJsonLd, WebPageJsonLd } from 'next-seo';
import { ArrowRight, BookOpen, CalendarDays, FileCheck, Route, Search, Upload } from 'lucide-react';

import { GradCap, Logo, PenCheck, PenCircle } from '@components/brand/pen';
import { Paper } from '@components/layouts/paper';
import { Button } from '@components/ui/button';

const DONE = [
  { term: '1-1', credit: 16, courses: ['영어 I', '글쓰기', '미적분학', '일반물리학'] },
  { term: '1-2', credit: 17, courses: ['영어 II', '다변수해석학', '일반생물학', '경제학 입문'] },
];
const NEXT = [
  { name: '컴퓨터 네트워킹', picked: true },
  { name: '전공 3학점', picked: false },
  { name: '인문사회 3학점', picked: false },
  { name: '논문연구 I 3학점', picked: false },
];

const TOOLS = [
  {
    href: '/dashboard/graduation/requirements-guide',
    icon: BookOpen,
    title: '졸업요건 안내',
    body: '학번과 전공별 기준, 학사편람 쪽수',
  },
  {
    href: '/dashboard/graduation/certificate-builder',
    icon: FileCheck,
    title: '확인서',
    body: '졸업 이수요건 확인서를 엑셀로 받기',
  },
  { href: '/dashboard/timetable', icon: CalendarDays, title: '시간표', body: '분반을 골라 겹치지 않게 짜기' },
  { href: '/dashboard/course/search', icon: Search, title: '강의 찾기', body: '학기, 학과, 요건으로 찾기' },
  { href: '/dashboard/roadmap', icon: Route, title: '로드맵', body: '학과별 추천 순서로 수강 계획 세우기' },
];

/** 실제 화면을 줄인 그림. 눌러지지 않으므로 보조기기에는 숨긴다. */
function Preview() {
  return (
    <div aria-hidden="true" className="mt-14 grid gap-3 select-none sm:grid-cols-3">
      {DONE.map((term) => (
        <div key={term.term} className="border-border rounded-xl border p-4 max-sm:hidden">
          <p className="mb-2 flex items-center gap-2">
            <strong className="text-lg">{term.term}</strong>
            <span className="text-muted-foreground flex-1 text-sm">{term.credit}학점</span>
            <PenCheck />
          </p>
          {term.courses.map((name) => (
            <p key={name} className="text-sm leading-7 text-slate-700">
              {name}
            </p>
          ))}
        </div>
      ))}
      <div className="border-foreground rounded-xl border p-4">
        <p className="mb-2 flex items-center gap-2">
          <strong className="text-lg">2-1</strong>
          <span className="text-muted-foreground text-sm">12학점</span>
        </p>
        <div className="space-y-1.5">
          {NEXT.map((slot) =>
            slot.picked ? (
              <p key={slot.name} className="border-border text-primary border-b py-1.5 text-sm font-bold">
                {slot.name}
              </p>
            ) : (
              <p key={slot.name} className="border-input text-muted-foreground border-b border-dashed py-1.5 text-sm">
                {slot.name}
              </p>
            ),
          )}
        </div>
      </div>
    </div>
  );
}

export default function MainPage() {
  return (
    <>
      <NextSeo
        title="홈"
        description="GIST 학부생을 위한 졸업 관리 서비스. 성적표를 올리면 남은 학점과 요건을 보여 드려요."
      />
      <OrganizationJsonLd
        type="Organization"
        name="Gijol"
        url="https://gijol.vercel.app"
        logo="https://gijol.vercel.app/favicon-512x512.png"
      />
      <WebPageJsonLd
        id="https://gijol.vercel.app"
        name="Gijol - 졸업 관리 시스템"
        description="GIST 학부생을 위한 졸업 요건 분석 및 로드맵 관리 플랫폼"
      />
      <Head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebApplication',
              name: 'Gijol',
              description: 'GIST 학부생을 위한 졸업 요건 분석 및 로드맵 관리 플랫폼',
              url: 'https://gijol.vercel.app',
              applicationCategory: 'EducationalApplication',
              operatingSystem: 'Web',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
            }),
          }}
        />
      </Head>

      <Paper className="pb-12">
        <header className="pt-3">
          <Logo />
        </header>

        <main>
          <section className="flex items-center justify-between gap-10 pt-10 pb-10 md:pt-14 md:pb-12">
            <div>
              <h1 className="text-3xl leading-snug font-bold sm:text-5xl sm:leading-snug">
                졸업까지 <PenCircle>몇 학점</PenCircle>
                <br />
                남았을까요?
              </h1>
              <p className="text-muted-foreground mt-6 max-w-[34ch] text-lg leading-8">
                ZEUS 성적표를 올리면 GIST 학사편람 기준으로 남은 학점과 요건을 보여 드려요.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link href="/dashboard/graduation/upload?new=1">
                    <Upload aria-hidden="true" />
                    성적표 올리기
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/dashboard">내 졸업 보기</Link>
                </Button>
              </div>
            </div>
            <GradCap className="w-64 max-lg:hidden" />
          </section>

          <nav aria-label="기능">
            <ul className="border-border divide-border divide-y border-y">
              {TOOLS.map((tool) => (
                <li key={tool.href}>
                  <Link
                    href={tool.href}
                    className="group hover:bg-muted flex min-h-16 items-center gap-x-3 px-2 py-3 transition-colors"
                  >
                    <tool.icon aria-hidden="true" className="text-primary size-5 shrink-0" strokeWidth={1.8} />
                    <span className="flex-1 sm:flex sm:items-center">
                      <strong className="block w-32 shrink-0 text-lg">{tool.title}</strong>
                      <span className="text-muted-foreground max-sm:text-sm">{tool.body}</span>
                    </span>
                    <ArrowRight aria-hidden="true" className="text-muted-foreground size-5 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <Preview />
        </main>

        <footer className="text-muted-foreground mt-10 flex flex-wrap gap-x-6 text-sm">
          {[
            ['자주 묻는 질문', 'https://choieungi-project.notion.site/Q-A-9e325eabef4e479a8f47e95eb90bb344'],
            ['팀 소개', 'https://choieungi-project.notion.site/Team-Gijol-e5e279e91a0646c2a84b548873601a3f'],
          ].map(([label, href]) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground flex min-h-11 items-center"
            >
              {label}
            </a>
          ))}
        </footer>
      </Paper>
    </>
  );
}
