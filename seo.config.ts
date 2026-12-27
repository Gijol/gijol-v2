// Base URL for the application - dynamically set based on environment
const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://gijol.vercel.app';

export const SEO = {
  titleTemplate: '%s | Gijol',
  defaultTitle: 'Gijol - GIST 졸업요건 확인',
  description: '성적표를 올리면 남은 졸업요건을 알려주고, 남은 학기 계획과 시간표까지 짤 수 있어요.',
  canonical: BASE_URL,
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: BASE_URL,
    title: 'Gijol - GIST 졸업요건 확인',
    description: '성적표를 올리면 남은 졸업요건을 알려주고, 남은 학기 계획과 시간표까지 짤 수 있어요.',
    siteName: 'Gijol',
    images: [
      {
        url: `${BASE_URL}/api/og`,
        width: 1200,
        height: 630,
        alt: 'Gijol - GIST 졸업요건 확인',
      },
    ],
  },
  twitter: {
    handle: '@gijol',
    site: '@gijol',
    cardType: 'summary_large_image',
  },
  additionalMetaTags: [
    { name: 'application-name', content: 'Gijol' },
    { name: 'apple-mobile-web-app-capable', content: 'yes' },
    { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
    { name: 'apple-mobile-web-app-title', content: 'Gijol' },
    { name: 'format-detection', content: 'telephone=no' },
    { name: 'mobile-web-app-capable', content: 'yes' },
  ],
  additionalLinkTags: [
    {
      rel: 'icon',
      href: '/favicon-32x32.png',
      sizes: '32x32',
      type: 'image/png',
    },
    {
      rel: 'apple-touch-icon',
      href: '/apple-touch-icon.png',
    },
    {
      rel: 'manifest',
      href: '/manifest.json',
    },
  ],
};
