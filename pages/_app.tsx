import type { ReactElement, ReactNode } from 'react';
import type { NextPage } from 'next';
import type { AppProps } from 'next/app';
import Head from 'next/head';
import localFont from 'next/font/local';
import { DefaultSeo } from 'next-seo';
import { Analytics } from '@vercel/analytics/react';
import { SEO } from '../seo.config';
import '../public/global.css';

const myFont = localFont({
  src: [
    {
      path: '../public/fonts/에이투지체-4Regular.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../public/fonts/에이투지체-7Bold.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-atoz',
});

export type NextPageWithLayout = NextPage & {
  getLayout?: (page: ReactElement) => ReactNode;
};

type AppPropsWithLayout = AppProps & {
  Component: NextPageWithLayout;
};

export default function App({ Component, pageProps }: AppPropsWithLayout) {
  const getLayout = Component.getLayout ?? ((page) => page);

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
      </Head>
      <DefaultSeo {...SEO} />
      {/* 대화상자와 목록은 body에 바로 붙으므로 글꼴 변수를 문서 전체에 둔다. */}
      <style jsx global>{`
        :root {
          --font-atoz: ${myFont.style.fontFamily};
        }
      `}</style>
      <div className={myFont.className}>{getLayout(<Component {...pageProps} />)}</div>
      <Analytics />
    </>
  );
}
