import { getMajorCoursePrefixes } from '../rule-catalog/academic-programs';

export const LANGUAGE_BASIC_CODES = new Set([
  'GS1601',
  'GS1602',
  'GS1603',
  'GS1604',
  'GS1607',
  'GS2652',
  'GS1511',
  'GS1512',
  'GS1513',
  'GS1531',
  'GS1532',
  'GS1533',
  'GS1534',
  'GS1535', // 심화 글쓰기: AI 시대의 글쓰기와 나
  'GS1605', // 실용적 대화법
  'GS1606', // 과학 기사 읽기
  'GS2651', // 영어 토론과 논증
  'GS2653', // 연구 윤리의 이해와 토론
  'GS2654', // 창의적 영어 표현법
  'GS2655', // 디지털 시대의 저널리즘과 과학 기사 쓰기
  'GS3651', // 영어 III: 이공계 논문쓰기
]);
export const LANGUAGE_KEYWORDS = ['english', 'writing', '영어', '글쓰기'];

// ========== 영어 과목 세분화 ==========

// 영어 I (2학점) - 필수
export const ENGLISH_I_REQUIRED = new Set(['GS1607']); // 2021학번 이후 필수
export const ENGLISH_I_LEGACY = new Set(['GS1601', 'GS1603']); // 2021 이전 학번용
export const ENGLISH_I_ALL = new Set([...Array.from(ENGLISH_I_REQUIRED), ...Array.from(ENGLISH_I_LEGACY)]);

// 영어 II (2학점) - 필수
export const ENGLISH_II_REQUIRED = new Set(['GS2652']); // 2021학번 이후 필수
export const ENGLISH_II_LEGACY = new Set(['GS1602', 'GS1604']); // 2021 이전 학번용
export const ENGLISH_II_ALL = new Set([...Array.from(ENGLISH_II_REQUIRED), ...Array.from(ENGLISH_II_LEGACY)]);

// 영어 선택 - 선이수 조건 없음
export const ENGLISH_OPTIONAL = new Set(['GS1605', 'GS1606', 'GS2651', 'GS2653', 'GS2654']);

// 영어 고급 - 영어I + 영어II 이수 후에만 수강 가능
export const ENGLISH_ADVANCED = new Set(['GS2655', 'GS3651']);

// 전체 영어 과목
export const ENGLISH_ALL = new Set([
  ...Array.from(ENGLISH_I_ALL),
  ...Array.from(ENGLISH_II_ALL),
  ...Array.from(ENGLISH_OPTIONAL),
  ...Array.from(ENGLISH_ADVANCED),
]);

// ========== 글쓰기 과목 세분화 ==========

// 글쓰기 기초 (3과목)
export const WRITING_BASIC = new Set(['GS1511', 'GS1512', 'GS1513']);

// 글쓰기 심화 (4과목) - 기초 이수자만 추가 수강 가능, 심화 이수자는 기초 수강 불가
export const WRITING_ADVANCED = new Set(['GS1531', 'GS1532', 'GS1533', 'GS1535']);

// 전체 글쓰기 과목
export const WRITING_ALL = new Set([...Array.from(WRITING_BASIC), ...Array.from(WRITING_ADVANCED)]);

// ========== 기초과학 분야별 과목 정의 ==========

// 수학 분야
export const MATH_CALCULUS = new Set(['GS1001', 'GS1011']); // 미적분학 (필수)
export const MATH_ELECTIVE = new Set(['GS2001', 'GS2002', 'GS2004']); // 선택 1과목 (다변수/미방/선대)

// 물리 분야
export const PHYSICS_LECTURE = new Set(['GS1101', 'GS1102', 'GS1103', 'GS1104']);
export const PHYSICS_LAB = new Set(['GS1111', 'GS1112']);

// 화학 분야
export const CHEMISTRY_LECTURE = new Set(['GS1201', 'GS1202', 'GS1203', 'GS1204']);
export const CHEMISTRY_LAB = new Set(['GS1211', 'GS1212']);

// 생명 분야
export const BIOLOGY_LECTURE = new Set(['GS1301', 'GS1302', 'GS1303']);
export const BIOLOGY_LAB = new Set(['GS1311']);

// SW 분야
export const SW_COURSES = new Set(['GS1401', 'GS1490']);

// ========== 기초과학 전체 과목 코드 ==========
export const SCIENCE_BASIC_CODES = new Set([
  // 수학
  ...Array.from(MATH_CALCULUS),
  ...Array.from(MATH_ELECTIVE),
  'GS1002',
  'GS1012', // 추가 수학 과목
  // 물리
  ...Array.from(PHYSICS_LECTURE),
  ...Array.from(PHYSICS_LAB),
  // 화학
  ...Array.from(CHEMISTRY_LECTURE),
  ...Array.from(CHEMISTRY_LAB),
  // 생물
  ...Array.from(BIOLOGY_LECTURE),
  ...Array.from(BIOLOGY_LAB),
  // SW
  ...Array.from(SW_COURSES),
]);
export const SCIENCE_KEYWORDS = [
  '수학',
  '미적분',
  '해석학',
  '선형대수',
  '미분방정식',
  '물리',
  '화학',
  '생물',
  '생명',
  '프로그래밍',
  '코딩',
  'programming',
  'physics',
  'chemistry',
  'biology',
  'data science',
  '데이터 과학',
];

export const ETC_MANDATORY_CODES = new Set(['GS1901', 'GS9301', 'UC0902', 'UC0901', 'UC0202', 'UC9331']);
export const THESIS_SUFFIXES = ['9102', '9103'];
export const ZERO_CREDIT_PE_PREFIX = ['GS01', 'GS02'];

// ========== 무학점 필수: 예체능(체육/예능) 실기 과목 ==========
// 체육(GS0101~0115): 축구, 테니스, 농구, 배드민턴, 탁구, 요가, 골프, 힙합댄스, 태권도, 헬스, 수영, 볼링, 야구, 암벽등반 등
export const PHYSICAL_EDUCATION_CODES = new Set([
  'GS0101',
  'GS0102',
  'GS0103',
  'GS0104',
  'GS0105',
  'GS0106',
  'GS0107',
  'GS0108',
  'GS0109',
  'GS0110',
  'GS0111',
  'GS0112',
  'GS0113',
  'GS0114',
  'GS0115',
]);

// 예능(GS0201~0213): 피아노, 플룻, 바이올린, 첼로, 클라리넷, 어쿠스틱기타, 일렉기타, 베이스기타, 드럼, 보컬, 드로잉, 컴퓨터음악 만들기 등
export const ARTS_EDUCATION_CODES = new Set([
  'GS0201',
  'GS0202',
  'GS0203',
  'GS0204',
  'GS0205',
  'GS0206',
  'GS0207',
  'GS0208',
  'GS0209',
  'GS0210',
  'GS0211',
  'GS0212',
  'GS0213',
]);
export const COMMON_MAJOR_PREFIXES = getMajorCoursePrefixes();

export const HUMANITY_KEYWORDS = [
  '인문',
  '사회',
  '경제',
  '정치',
  '문화',
  '역사',
  '철학',
  '심리',
  '마음',
  '행동',
  '행복',
  '문학',
  '예술',
  '콘텐츠',
  '오타쿠',
  'game theory',
];

// HUS (문사철) - 문학, 역사, 철학 관련 과목
export const HUS_COURSES = new Set<string>([
  // 2026 편람 교과목 표 및 수강신청 시스템 HUS 이수구분으로 확인한 과목
  'HS2531', // AI 픽션
  'HS2600', // 미술사의 이해
  'HS2619', // 예술과 철학: 미학적 상상력
  'HS2622', // 미학과 예술의 이해
  'HS2623', // 고대 철학의 이해
  'HS2624', // 서양철학사의 이해
  'HS3611', // 과학기술과 현대세계
  'HS2502', // 한국문학사의 쟁점
  'HS2503', // 한국현대소설의 이해
  'HS2505', // 고전시가의 이해
  'HS2506', // 한국현대시인론
  'HS2507', // 시의 이해
  'HS2509', // 한국현대소설의 사회적 성찰
  'HS2510', // 한국고전문학과 사상
  'HS2511', // 현대시 읽기
  'HS2512', // 한국소설 속의 여성들
  'HS2521', // 영웅과 반영웅: 서구근대문학의 이해Ⅰ
  'HS2522', // 개성과 정체성: 성장소설의 이해
  'HS2523', // 영어단편소설읽기
  'HS2524', // 희극의 발견
  'HS2525', // 근대의 모험: 서구근대문학의 이해 Ⅱ
  'HS2526', // 문학과 연인들
  'HS2544', // 문화콘텐츠의 이해
  'HS2581', // 한국문화의이해
  'HS2582', // 한글의역사
  'HS2601', // 동아시아의 전통과 현대
  'HS2602', // 한국사의 이해
  'HS2603', // 동아시아의 근대화
  'HS2605', // 한국의 문화유산
  'HS2611', // 국제관계의 역사
  'HS2612', // 서양 고대와 중세 문명
  'HS2613', // 현대서양의 형성과 전개
  'HS2614', // 초기 근대의 서양
  'HS2615', // 사회주의: 이론과 역사
  'HS2616', // 장기 19세기 서양 역사
  'HS2617', // 서양 문명의 이해
  'HS2618', // 중동부 유럽 및 러시아의 역사
  'HS2621', // 비교종교학입문
  'HS2625', // 동양철학입문
  'HS2627', // 신화와 원형상징
  'HS2656', // 상품의 역사
  'HS2723', // 사회주의 경제의 시장경제전환론
  'HS2814', // 유토피아 픽션과 테크놀로지
  'HS3501', // 이상(李箱)문학과 과학
  'HS3502', // 시창작 특강
  'HS3504', // 한국근현대작가론
  'HS3505', // 20세기 한국여성작가론
  'HS3601', // 강대국의 흥망
  'HS3602', // 역사학특강
  'HS3603', // 서양사 자료의 비판과 해석
  'HS3604', // 서양사 특강
  'HS3605', // 조선시대 의례사
  'HS3621', // 현대철학 세미나
  'HS3623', // 한문으로 읽는 동양고전
  'HS3624', // 동양철학세미나
  'HS3625', // <노자> 사상의 이해
  'HS3626', // 현대중국과 동아시아 지정학
  'HS3662', // 동양사의 이해
  'HS3802', // 과학자 문학
  'HS3803', // 포스트휴먼 셰익스피어
  'HS3901', // 일본문화론
  'HS4611', // 인생의 의미 찾기: 동서양철학의 대답들
  'GS3801', // 과학기술과 젠더
  'GS2512', // 한국소설 속의 여성들
  'GS2521', // 영웅과 반영웅: 서구근대문학의 이해
  'GS2522', // 개성과 정체성: 영미 성장기 문학
  'GS2523', // 영어단편소설읽기
  'GS2524', // 희극의 발견
  'GS2525', // 근대의 모험: 서구근대문학의 이해 II
  'GS2526', // 문학과 연인들
  'GS2544', // 문화콘텐츠의 이해
  'GS2581', // 한국 문화의 이해
  'GS2582', // 한글의 역사
  'GS2601', // 동아시아의 전통과 현대
  'GS2602', // 한국사의 이해
  'GS2603', // 동아시아의 근대화
  'GS2611', // 국제관계의 역사
  'GS2612', // 서양 고대와 중세 문명
  'GS2613', // 현대서양의 형성과 전개
  'GS2614', // 초기 근대의 서양
  'GS2615', // 사회주의: 이론과 역사
  'GS2616', // 장기 19세기 서양 역사
  'GS2617', // 서양 문명의 이해
  'GS2618', // 중동부 유럽 및 러시아사의 역사
  'GS2621', // 비교종교학입문
  'GS2625', // 동양철학입문
  'GS2627', // 신화와 원형상징
  'GS2656', // 상품의 역사
  'GS2814', // 유토피아 픽션과 테크놀로지
  'GS3501', // 이상(李箱)문학과 과학
  'GS3502', // 시창작 특강
  'GS3504', // 한국근현대작가론
  'GS3505', // 20세기 한국여성작가론
  'GS3601', // 강대국의 흥망
  'GS3602', // 역사학 특강
  'GS3603', // 서양사 자료의 비판과 해석
  'GS3604', // 서양사 특강
  'GS3621', // 현대철학 세미나
  'GS3623', // 한문으로 읽는 동양고전
  'GS3624', // 동양철학세미나
  'GS3626', // 현대중국과 동아시아 지정학
  'GS3662', // 동양사의 이해
  'GS3802', // 과학자 문학
  'GS3803', // 포스트휴먼 셰익스피어
  'GS2501', // 이야기 문학과 삶
  'HS2501', // 이야기 문학과 삶
  'GS2528', // 문학과 연민들
  'HS2528', // 문학과 연민들
  'GS3605', // 조선시대사
]);

// PPE (철사과) - 철학, 정치, 경제, 사회 관련 과목
export const PPE_COURSES = new Set<string>([
  // 2026 편람 교과목 표 및 수강신청 시스템 PPE 이수구분으로 확인한 과목
  'HS2840', // 신기술 거버넌스
  'HS3720', // 미시경제학
  'HS3760', // 지식재산권법의 이해
  'HS3832', // 과학기술학 입문
  'HS4711', // 복잡계분석 및 AI정책전략 II
  'HS4790', // 사회과학 심화탐구 1
  'HS4791', // 사회과학 심화탐구 2
  'HS2620', // 철학의 근본 문제들
  'HS2661', // 논리학 입문
  'HS2701', // 한국사회의 이해
  'HS2702', // 미국사회의 이해
  'HS2703', // 세계화와 발전
  'HS2704', // 기업과 사회 Ⅰ
  'HS2705', // 정보사회론
  'HS2706', // 세계정치의 변환
  'HS2707', // 오타쿠 대중문화론
  'HS2708', // 기업과 사회 Ⅱ
  'HS2709', // 한국 현대정치사
  'HS2721', // 기초경제학
  'HS2722', // 한국경제의 이해
  'HS2724', // 거시경제학원론
  'HS2726', // 글로벌 경제의 이해
  'HS2727', // 동아시아 경제론
  'HS2730', // 해외경제론
  'HS2732', // 행동경제학 1
  'HS2733', // 행동경제학 2
  'HS2734', // 행복의 조건
  'HS2739', // 미시경제학원론
  'HS2742', // 인간의 마음과 행동 1
  'HS2743', // 인간의 마음과 행동 2
  'HS2747', // 인간관계의 심리학
  'HS2748', // 언어와 마음: 언어심리학적 접근
  'HS2749', // 심리학과 삶
  'HS2750', // 경영학원론
  'HS2751', // 전략경영 I
  'HS2752', // 기술혁신전략
  'HS2753', // 기술벤처창업론
  'HS2754', // 소셜네트워크 이론과 분석
  'HS2761', // 인권법: 현대사회의 인권 문제들
  'HS2762', // 법과 정의: 이념과 현실
  'HS2763', // 현대법학의 이해
  'HS2765', // 헌법과 국가
  'HS2767', // 범죄와 형벌
  'HS2781', // 국제관계론 Ⅰ
  'HS2782', // 국제관계론 Ⅱ
  'HS2783', // 과학기술과 전쟁
  'HS2784', // 고전 정치사상의 이해
  'HS2787', // 한국정치론
  'HS2788', // 민주주의론
  'HS2789', // 안보와 무기체계
  'HS2794', // 현대사회사상의 흐름
  'HS2795', // 문명으로 보는 21세기
  'HS2796', // 키워드로 보는 현대한국
  'HS2797', // 꿈의 사회학
  'HS2803', // 과학기술과 사회
  'HS2832', // 기술과 문화
  'HS2833', // 비판적 디자인
  'HS2834', // 역사 속의 과학
  'HS2839', // 인간의 미래
  'HS3631', // 마음과 컴퓨터
  'HS3632', // 합리적 판단과 선택
  'HS3633', // 과학철학 특강
  'HS3663', // 종교와 과학
  'HS3721', // 교육의 경제학
  'HS3722', // 미시경제론
  'HS3725', // 사회복지와 재정
  'HS3728', // 세계화 시대의 경제정책
  'HS3735', // 한국의 경제발전
  'HS3736', // 통일독일과 남북통일
  'HS3737', // 거시경제론
  'HS3752', // 전략경영 II
  'HS3753', // 기업집단의 이해
  'HS3754', // 사회물리학: 네트워크적 접근
  'HS3762', // 현대법사상 강독
  'HS3763', // 현대 법철학의 주제들
  'HS3764', // 뇌와 인지
  'HS3765', // 재정학
  'HS3766', // 인지심리학 및 실험
  'HS3767', // 인공지능 로봇의 윤리
  'HS3785', // 국가와 시민사회론
  'HS3786', // 정치경제론
  'HS3801', // 과학기술과 젠더
  'HS3831', // 과학기술학의 이해
  'HS3838', // 과학기술정책의 이해
  'HS3839', // 질병과 사회
  'HS3861', // 신경과학과 법
  'HS4610', // AI-Human 윤리학 기초론
  'HS4710', // 복잡계분석과 AI정책전략
  'HS4741', // 기술정보사회의 심리학
  'HS4762', // 인공지능 로봇의 법
  'HS4837', // 과학기술과 사회 연구 세미나
  'GS2661', // 논리와 비판적 사고
  'GS2725', // 사회복지와 재정
  'GS2728', // 세계화 시대의 경제정책
  'GS2731', // 미시경제학
  'GS2735', // 한국의 경제발전
  'GS2736', // 통일독일과 남북 통일
  'GS2785', // 국가와 시민사회론
  'GS2786', // 정치경제론
  'GS2812', // 생명윤리와 법
  'GS2831', // 과학기술학의 이해(1)
  'GS2835', // 과학기술학 주제연구
  'GS3751', // 소셜네트워크와 기업행동
  'GS4761', // 인공지능 로봇의 윤리
  'GS2620', // 철학의 근본 문제들
  'GS2701', // 한국사회의 이해
  'GS2702', // 미국사회의 이해
  'GS2703', // 세계화와 발전
  'GS2704', // 기업과 사회 I
  'GS2705', // 정보사회론
  'GS2706', // 세계정치의 변환
  'GS2707', // 오타쿠 대중문화론
  'GS2708', // 기업과 사회 II
  'GS2709', // 한국 현대정치사
  'GS2724', // 거시경제학
  'GS2726', // 글로벌 경제의 이해
  'GS2727', // 동아시아 경제론
  'GS2730', // 해외경제론
  'GS2732', // 행동경제학 1
  'GS2733', // 행동경제학 2
  'GS2734', // 행복의 조건
  'GS2742', // 인간의 마음과 행동 1
  'GS2743', // 인간의 마음과 행동 2
  'GS2747', // 인간관계의 심리학
  'GS2748', // 언어와 마음: 언어심리학적 접근
  'GS2750', // 경영학원론
  'GS2751', // 전략경영 I
  'GS2752', // 기술혁신전략
  'GS2753', // 기술벤처창업론
  'GS2761', // 인권법
  'GS2762', // 법과 정의: 이념과 현실
  'GS2763', // 현대법학의 이해
  'GS2765', // 헌법과 국가
  'GS2787', // 한국정치론
  'GS2788', // 민주주의론
  'GS2794', // 현대사회사상의 흐름
  'GS2795', // 문명으로 보는 21세기
  'GS2796', // 키워드로 보는 현대한국
  'GS2797', // 꿈의 사회학
  'GS2803', // 과학기술과 사회
  'GS2832', // 기술과 문화
  'GS2833', // 비판적 디자인
  'GS2834', // 역사 속의 과학
  'GS3631', // 마음과 컴퓨터
  'GS3632', // 합리적 판단과 선택
  'GS3633', // 과학철학 특강
  'GS3663', // 종교와 과학
  'GS3721', // 교육의 경제학
  'GS3752', // 전략경영 II
  'GS3753', // 기업집단의 이해
  'GS3735', // 한국의 경제발전
  'GS3736', // 통일독일과 남북 통일
  'GS3785', // 현대법사상 강독 / 국가와 시민사회론
  'GS3763', // 현대 법철학의 주제들
  'GS3764', // 뇌와 인지
  'GS3765', // 재정학
  'GS3786', // 정치경제론
  'GS3838', // 과학기술정책의 이해
  'GS3861', // 신경과학과 법
  'GS4741', // 기술정보사회의 심리학
  'GS4762', // 인공지능 로봇의 법
  'GS4837', // 과학기술과 사회 연구 세미나
]);

// GSC (일반선택) - HUS/PPE에 속하지 않는 인문사회 일반 선택 과목
export const GSC_COURSES = new Set<string>([
  'GS1541', // 기초음악이론
  'GS3510', // 현대음악과 과학기술의 이해
  'GS1750', // AI 와 블록체인, 투자와 금융
  'GS2541', // 서양음악의 이해
  'GS2542', // 오페라와 판소리
  'GS2543', // 현대 예술의 이해
  'GS2545', // 예술과 과학
  'GS2791', // 유라시아 깊이 읽기
  'GS2792', // 커뮤니케이션론 I
  'GS2793', // 커뮤니케이션론 II
  'GS2801', // 연구윤리
  'GS2802', // 과학기술정책론
  'GS2804', // 에너지와 인간
  'GS2807', // 현대과학 고전 논문 강독
  'GS2810', // 빅히스토리: 우주와 인간의 역사
  'GS2812', // 생명윤리와 법
  'GS2815', // 문화공학 I
  'GS2816', // 문화공학 II
  'GS2817', // 문화와 도시재생 연구
  'GS2818', // 융합사고론
  'GS2819', // 이미지론: 보는 법
  'GS2821', // 대중강연:융합시대의 리더 육성 프로젝트
  'GS2822', // AI와 나
  'GS2823', // 수학의 위대한 순간들 - AI
  'GS2824', // 문명과 수학
  'GS2825', // 연구자 되기
  'GS2911', // 중국어 1
  'GS2912', // 중국어 2
  'GS2913', // 한자와 한문의 기초
  'GS2921', // 스페인의 문화와 언어
  'GS2922', // 중급스페인어
  'GS2931', // 독일어 1
  'GS2932', // 독일어 2
  'GS2933', // 일본어 문법
  'GS3506', // 서양연극사
  'GS3507', // 콘텐츠 기획과 제작
  'GS3506', // 서양연극사 2025
  'GS3066', // 서양연극사 2021, 2023
  'GS3056', // 서양연극사 2022, 2024
]);

// 뒷 4자리 추출 함수 (HS2503 → 2503)
export function getCourseSuffix(code: string): string {
  return code.replace(/^[A-Z]+/, '');
}

// HUS/PPE/GSC suffix Set 생성 (같은 suffix면 같은 과목으로 인정)
export const HUS_SUFFIXES = new Set<string>(Array.from(HUS_COURSES).map(getCourseSuffix));
export const PPE_SUFFIXES = new Set<string>(Array.from(PPE_COURSES).map(getCourseSuffix));
export const GSC_SUFFIXES = new Set<string>(Array.from(GSC_COURSES).map(getCourseSuffix));

// 전체 인문사회 과목 (HUS + PPE + GSC 합집합)
export const ALL_HUMANITIES_COURSES = new Set<string>([
  ...Array.from(HUS_COURSES),
  ...Array.from(PPE_COURSES),
  ...Array.from(GSC_COURSES),
]);

// 전체 인문사회 suffix Set (suffix 매칭용)
export const ALL_HUMANITIES_SUFFIXES = new Set<string>([
  ...Array.from(HUS_SUFFIXES),
  ...Array.from(PPE_SUFFIXES),
  ...Array.from(GSC_SUFFIXES),
]);

export type HumanitiesArea = 'HUS' | 'PPE' | 'GSC';

/** 인문사회 과목을 여는 코드. 뒤 4자리 비교는 이 코드끼리만 의미가 있다. */
export const HUMANITIES_CODE_PREFIXES = new Set(['HS', 'GS', 'EB', 'LH', 'MB', 'PP', 'SS']);

/**
 * 문화기술(CT) 2천번대는 인문사회 '모' 과목과 강의를 공유한다(2026 편람 p.22).
 * CT2502(현대 예술의 이해)와 HS2502(한국문학사의 쟁점)처럼 번호만 같은 과목이 있어 직접 대응시킨다.
 */
const SHARED_CODE_AREAS: Record<string, HumanitiesArea> = {
  CT2501: 'PPE',
  CT2502: 'GSC',
  CT2504: 'GSC',
  CT2505: 'GSC',
  CT2506: 'GSC',
  CT2521: 'HUS',
  CT2544: 'HUS',
  CT2661: 'PPE',
  CT2824: 'GSC',
  CT2832: 'PPE',
  // MB3767(인공지능 로봇의 윤리)의 과거 표기
  MM3767: 'PPE',
};

/** 인문사회 세부 영역. MM2701(확률과 통계)이 HS2701(한국사회의 이해)로 잡히지 않도록 접두어를 먼저 본다. */
export function getHumanitiesAreas(rawCode: string): HumanitiesArea[] {
  const code = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (SHARED_CODE_AREAS[code]) return [SHARED_CODE_AREAS[code]];
  if (!HUMANITIES_CODE_PREFIXES.has(code.match(/^[A-Z]+/)?.[0] ?? '')) return [];
  const suffix = getCourseSuffix(code);
  const areas: HumanitiesArea[] = [];
  if (HUS_SUFFIXES.has(suffix)) areas.push('HUS');
  if (PPE_SUFFIXES.has(suffix)) areas.push('PPE');
  if (GSC_SUFFIXES.has(suffix)) areas.push('GSC');
  return areas;
}
