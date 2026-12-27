import { ImageResponse } from '@vercel/og';

export const config = {
  runtime: 'edge',
};

const WORDMARK =
  'M25 395Q25 289 76.5 201Q128 113 217.5 61.5Q307 10 415 10Q508 10 582.5 43Q657 76 710 140L615 240Q581 194 529.5 169.5Q478 145 415 145Q346 145 290 177.5Q234 210 202 267Q170 324 170 395Q170 469 200.5 525.5Q231 582 284.5 613.5Q338 645 405 645Q494 645 549.5 602Q605 559 620 480L395 480L395 355L775 355L775 375Q775 504 728 595.5Q681 687 597.5 733.5Q514 780 405 780Q302 780 214.5 728.5Q127 677 76 589Q25 501 25 395ZM980 255L980 770L840 770L840 255ZM875 925L965 840Q976 854 990.5 859.5Q1005 865 1025 865Q1053 865 1071.5 849.5Q1090 834 1090 805L1090 255L1225 255L1225 805Q1225 863 1200 906Q1175 949 1131.5 972Q1088 995 1035 995Q981 995 944 978Q907 961 875 925ZM1285 510Q1285 436 1320 375.5Q1355 315 1417 280Q1479 245 1555 245Q1631 245 1694 280Q1757 315 1793.5 375.5Q1830 436 1830 510Q1830 584 1793.5 646Q1757 708 1694 744Q1631 780 1555 780Q1479 780 1417 744Q1355 708 1320 646Q1285 584 1285 510ZM1690 510Q1690 451 1651 413Q1612 375 1555 375Q1498 375 1461.5 412.5Q1425 450 1425 510Q1425 570 1462 610Q1499 650 1555 650Q1615 650 1652.5 610.5Q1690 571 1690 510ZM2030 0L2030 770L1890 770L1890 0Z';

/** 링크를 공유할 때 보이는 그림. 서비스와 같은 스프링 노트 한 장이다. */
export default async function handler(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const title = searchParams.get('title');
  const description = searchParams.get('description') || 'GIST 학부생 졸업요건 확인';

  const [regular, bold] = await Promise.all(
    ['에이투지체-4Regular.ttf', '에이투지체-7Bold.ttf'].map((file) =>
      fetch(new URL(`${origin}/fonts/${file}`)).then((response) => response.arrayBuffer()),
    ),
  );

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        padding: '56px 48px 0',
        backgroundColor: '#DFE2E7',
        color: '#22252E',
        fontFamily: 'AtoZ',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '40px 88px 72px',
          borderRadius: '10px 10px 0 0',
          backgroundColor: '#fff',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: -24,
            left: 24,
            right: 24,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          {Array.from({ length: 14 }, (_, index) => (
            <div key={index} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ width: 14, height: 42, borderRadius: 7, backgroundColor: '#8A909C' }} />
              <div style={{ width: 22, height: 22, borderRadius: 11, marginTop: 4, backgroundColor: '#DFE2E7' }} />
            </div>
          ))}
        </div>
        <svg width="373" height="210" viewBox="0 -140 2060 1160">
          <path d={WORDMARK} fill="#22252E" />
          <g fill="none" stroke="#1F46B4" strokeWidth="62" strokeLinecap="round" strokeLinejoin="round">
            <path d="M735 60C850 5 945 -45 1040 -85C1140 -45 1240 0 1335 55C1240 105 1140 150 1042 190C940 150 840 110 735 60Z" />
            <path d="M1335 55C1342 120 1340 170 1332 235" />
          </g>
        </svg>
        {title && title !== 'Gijol' && <div style={{ marginTop: 28, fontSize: 64, fontWeight: 700 }}>{title}</div>}
        <div style={{ marginTop: 20, fontSize: 44, color: title && title !== 'Gijol' ? '#5B606E' : '#22252E' }}>
          {description}
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'AtoZ', data: regular, weight: 400, style: 'normal' },
        { name: 'AtoZ', data: bold, weight: 700, style: 'normal' },
      ],
    },
  );
}
