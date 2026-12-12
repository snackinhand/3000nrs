// 3천만분의 1 — 간호사 인생 시뮬레이션 엔진 (브라우저와 node에서 같이 씀)
// 수치는 공개 통계의 대략값이다. 출처는 SOURCES, 확인이 필요한 값은 UI에 '대략'으로 표시.
(function (root) {
'use strict';

// w: 그 나라 간호·조산 인력(천 명) — 태어날 확률의 가중치. 세계은행 SH.MED.NUMW.P3 × 2023 인구,
//    중국·일본은 국가 통계, 한국은 요양기관 근무 간호사(2023), 사우디는 사우디 국적 간호사(GAStat 2023)
// dens: 인구 1천 명당 간호·조산 인력(세계은행, 2018~2023 최신값)
// pay: 간호사 월급의 흔한 값(미화, 세전, 경력 중간쯤). ratio: 일반 병동 한 근무당 환자 수(흔한 값)
// emig: 해외 취업 제안이 올 확률(한 번의 기회당), dest: 주로 가는 나라, retire: 흔한 퇴직 나이
const COUNTRIES = {
  CN: { name: '중국', w: 5640, dens: 3.7, pay: 1000, ratio: 12, emig: 0.03, dest: ['US'], retire: 55,
    intro: '등록 간호사 약 563만 명(2023). 대형 종합병원 간호사는 낮에 평균 8명, 밤에 23명을 맡았다는 연구가 있어요. 대도시 대형 병원에 사람이 몰리고, 정규 편제(编制) 없이 계약직으로 일하는 간호사가 많아요.' },
  US: { name: '미국', w: 4506, dens: 13.4, pay: 7800, ratio: 5, emig: 0, dest: [], retire: 65,
    intro: '등록간호사 중위 연봉 약 9만 3천 달러(2024). 병동 환자 수를 법으로 정한 곳은 캘리포니아(1:5) 정도뿐이에요. 간호사의 약 6명 중 1명은 다른 나라에서 교육받았어요.' },
  IN: { name: '인도', w: 2473, dens: 1.7, pay: 300, ratio: 25, emig: 0.35, dest: ['SA', 'UK', 'US'], retire: 60,
    intro: '민간 병원 신규 간호사 월급은 1만 5천~3만 루피 정도로 알려져 있어요. 정부 기준은 병상 6개당 간호사 1명이지만, 실제 병동에서는 한 명이 20~50명을 맡는 곳이 많아요. 일부 병원은 의무 근무 계약(본드)을 걸고 졸업장을 보관하기도 해요. 케랄라 출신 간호사는 걸프 지역과 영국에 많아요.' },
  BR: { name: '브라질', w: 1162, dens: 5.5, pay: 820, ratio: 10, emig: 0.05, dest: ['UK'], retire: 62,
    intro: '간호인력의 대부분이 기술 간호사(técnico)와 보조원이에요. 2022년 간호 최저임금법이 생겼어요(간호사 월 R$4,750).' },
  JP: { name: '일본', w: 1570, dens: 13, pay: 2800, ratio: 7, emig: 0, dest: [], retire: 60,
    intro: '간호사 약 131만 명과 준간호사 약 25만 명(2022). 밤 근무를 16시간씩 하는 2교대 병원이 많아요.' },
  RU: { name: '러시아', w: 1012, dens: 7, pay: 650, ratio: 15, emig: 0, dest: [], retire: 58,
    intro: '간호사 한 명이 두 사람 몫의 정원(1.5~2배 근무)을 맡는 일이 흔해요. 월급은 지역마다 차이가 커요.' },
  DE: { name: '독일', w: 1020, dens: 12.3, pay: 4400, ratio: 13, emig: 0, dest: [], retire: 66,
    intro: '연구에서 독일 병동 간호사 한 명이 맡는 환자는 유럽에서 많은 편(약 13명)이었어요. 필리핀·인도·멕시코에서 간호사를 적극 데려와요.' },
  UK: { name: '영국', w: 654, dens: 9.6, pay: 3500, ratio: 8, emig: 0.03, dest: ['US'], retire: 66,
    intro: 'NHS 신규 간호사(밴드 5) 연봉 약 £29,970(2024/25). 2022~23년 새로 등록한 간호사 가운데 절반 가까이가 해외에서 교육받은 사람이었어요.' },
  FR: { name: '프랑스', w: 644, dens: 9.4, pay: 2600, ratio: 9, emig: 0, dest: [], retire: 63,
    intro: '병원 간호사(IDE)는 3교대 또는 12시간 근무를 해요. 2020년 세귀르 협약으로 공립 병원 직원 월급이 세후 €183 올랐어요.' },
  ID: { name: '인도네시아', w: 911, dens: 3.2, pay: 260, ratio: 15, emig: 0.12, dest: ['JP', 'SA'], retire: 58,
    intro: '정규직(PNS)이 아닌 계약·명예직(honorer) 간호사는 최저임금보다 낮게 받는 경우가 많아요.' },
  MX: { name: '멕시코', w: 393, dens: 3, pay: 600, ratio: 15, emig: 0.12, dest: ['US', 'DE'], retire: 60,
    intro: '인구 1천 명당 간호사가 OECD에서 가장 적은 축이에요. 미국 국경 근처에서는 미국 병원으로 옮기는 사람이 많아요.' },
  PH: { name: '필리핀', w: 550, dens: 4.8, pay: 550, ratio: 25, emig: 0.6, dest: ['US', 'UK', 'SA', 'DE'], retire: 60,
    intro: '면허 간호사는 많지만 상당수가 해외에서 일해요. 공립 병원 신규 간호사(Nurse I, SG-15)는 2024년 월 약 3만 8천 페소, 민간은 그보다 훨씬 적은 곳도 있어요.' },
  NG: { name: '나이지리아', w: 375, dens: 1.7, pay: 110, ratio: 25, emig: 0.45, dest: ['UK', 'US', 'SA'], retire: 60,
    intro: '최근 3년 동안 간호사 약 4만 2천 명, 2023년 한 해에만 1만 5천 명 넘게 나라를 떠났다고 간호위원회가 밝혔어요(2024년 2월). 간호사 평균 월급은 약 13만 5천 나이라로 알려졌어요.' },
  KR: { name: '대한민국', w: 252, dens: 9.1, pay: 2400, ratio: 15, emig: 0.1, dest: ['US'], retire: 60,
    intro: '면허 소지자 가운데 병원에서 일하는 사람은 약 절반(52.8%)이에요. 인구 1천 명당 임상 간호사는 OECD 평균보다 적어요. 3교대가 보통이에요.' },
  EG: { name: '이집트', w: 205, dens: 1.8, pay: 150, ratio: 20, emig: 0.3, dest: ['SA'], retire: 60,
    intro: '공립 병원 월급이 낮아 사우디 등 걸프 지역으로 가는 간호사가 많아요.' },
  SA: { name: '사우디아라비아', w: 94, dens: 6.6, pay: 1900, ratio: 6, emig: 0, dest: [], retire: 60,
    intro: '이 나라 간호사의 약 56%가 외국인(인도·필리핀 등)이에요(2023). 당신은 사우디 국적 간호사로, 정부는 자국민 간호사를 늘리려 해요.' },
  ET: { name: '에티오피아', w: 157, dens: 1.2, pay: 60, ratio: 20, emig: 0.25, dest: ['SA'], retire: 60,
    intro: '간호사가 부족한데도 졸업 후 일자리를 못 찾는 간호사가 많아요. 2023년 의료인들이 월급 인상을 요구했어요.' },
  PK: { name: '파키스탄', w: 129, dens: 0.5, pay: 200, ratio: 30, emig: 0.3, dest: ['SA', 'UK'], retire: 60,
    intro: '등록 간호사가 의사보다 적은 몇 안 되는 나라예요. 여성 간호사가 밤에 출퇴근하기 어려운 지역이 있어요.' },
  BD: { name: '방글라데시', w: 114, dens: 0.7, pay: 250, ratio: 30, emig: 0.2, dest: ['SA'], retire: 59,
    intro: '간호사가 의사보다 적어요. 공립 병원 병동에서 간호사 한 명이 수십 명을 보는 날이 많아요.' },
  KE: { name: '케냐', w: 126, dens: 2.3, pay: 400, ratio: 25, emig: 0.35, dest: ['UK', 'SA', 'US'], retire: 60,
    intro: '2017년 간호사 파업은 약 5개월 이어졌어요. 정부끼리 맺은 협약으로 영국·사우디에 간호사를 보내요.' },
};

// 해외로 갔을 때의 길 (대략)
const MIGRATION = {
  US: { hurdle: 'NCLEX 시험, 영어 시험, 이민 비자 대기(수년)', start: 0.85, success: 0.55 },
  UK: { hurdle: '영어 시험(OET/IELTS), CBT·OSCE 시험, 비자 비용', start: 0.8, success: 0.65 },
  DE: { hurdle: '독일어 B1~B2, 면허 인정 절차 동안 간호보조로 근무', start: 0.65, success: 0.55 },
  SA: { hurdle: '2년 계약, 가족 동반 어려움, 소득세 없음', start: 0.4, success: 0.8 },
  JP: { hurdle: 'EPA 후보자로 일하며 일본어로 국가시험(합격률 낮은 편)', start: 0.6, success: 0.3 },
};

// 나라별 실제 사건(연도 기준). fx: 효과, strike: 파업 결정을 부름
const HISTORY = {
  KR: [
    { y: 2015, t: '메르스가 병원을 통해 퍼졌어요. 병원 안에서 감염된 간호사들도 있었어요.', fx: { mind: -6 } },
    { y: 2024, t: '전공의들이 집단으로 사직했어요. 진료지원(PA) 일이 간호사에게 몰렸어요.', fx: { mind: -8, skill: 4 } },
    { y: 2024, t: '간호법이 국회를 통과했어요(2025년 6월 시행).', fx: { mind: 4 } },
  ],
  US: [
    { y: 2021, t: '여행 간호사(travel nurse) 시급이 크게 올랐어요. 병원을 떠나 계약직으로 옮기는 동료가 늘었어요.', fx: { money: 6000 } },
    { y: 2023, t: '뉴욕 두 대형 병원 간호사 7천여 명이 인력 기준과 임금을 요구하며 사흘 동안 파업했어요.', strike: true },
  ],
  UK: [
    { y: 2022, t: '왕립간호협회(RCN)가 106년 역사상 처음으로 전국 파업을 결정했어요.', strike: true },
  ],
  CN: [
    { y: 2020, t: '우한에 전국 의료인 4만 2천여 명이 지원을 갔고, 그중 약 2만 8,600명이 간호사였어요.', fx: { mind: -6, skill: 3 } },
  ],
  JP: [
    { y: 2011, t: '동일본대지진. 피해 지역 병원으로 지원 근무를 갔어요.', fx: { mind: -5, skill: 3 } },
    { y: 2022, t: '정부가 구급 의료를 맡는 병원의 간호직원 월급을 평균 약 4천 엔(수입의 약 1%) 올렸어요.', fx: { mind: 1 } },
  ],
  BR: [
    { y: 2022, t: '간호 최저임금법이 통과됐지만 재원 문제로 시행이 한동안 멈췄어요.', fx: { mind: -2 } },
  ],
  FR: [
    { y: 2020, t: '세귀르 협약으로 공립 병원·요양시설 직원 월급이 세후 €183 올랐어요.', fx: { payUp: 0.07 } },
  ],
  NG: [
    { y: 2023, t: '환율이 크게 떨어졌어요. 같은 월급으로 살 수 있는 것이 절반 가까이 줄었어요.', fx: { payUp: -0.4, mind: -5 } },
  ],
  KE: [
    { y: 2017, t: '공공 병원 간호사들이 단체협약 이행을 요구하며 파업에 들어갔어요.', strike: true },
  ],
  PH: [
    { y: 2020, t: '정부가 신규 해외 취업 의료인을 연간 5천 명으로 제한했어요(2021년 6,500명, 그해 말 7,000명으로 완화).', fx: { emigBlock: true } },
  ],
  DE: [
    { y: 2020, t: '간호 교육이 통합 과정(Pflegefachfrau/-mann)으로 바뀌었어요.', fx: {} },
  ],
};

const COVID_DEATH_HEAVY = ['US', 'BR', 'MX', 'IN', 'UK', 'RU'];

const DEPTS = [
  { id: 'ward', label: '일반 병동', r: 1, stress: 1, viol: 1, learn: 1 },
  { id: 'icu', label: '중환자실', r: 0.3, stress: 1.3, viol: 0.8, learn: 1.4 },
  { id: 'er', label: '응급실', r: 0.8, stress: 1.4, viol: 2.2, learn: 1.3 },
  { id: 'or', label: '수술실', r: 0.15, stress: 0.9, viol: 0.4, learn: 1.1 },
  { id: 'comm', label: '지역 보건소', r: 0.6, stress: 0.6, viol: 0.7, learn: 0.7, pay: 0.9 },
];

// 올해의 마음: 한 해 동안 어디에 힘을 둘지. 확률을 옮길 뿐 결과를 정하지 않는다.
const FOCUS = [
  { id: 'bed', label: '환자 곁', hint: '환자와 보내는 시간이 늘어요. 고마움을 듣는 날도, 지치는 날도 늘어요.', fx: { skill: 1, mind: -1 }, thanks: 1.6 },
  { id: 'study', label: '배우기', hint: '교육과 자격 공부에 시간을 써요. 숙련이 빨리 늘지만 쉬는 날이 줄어요.', fx: { skill: 3, mind: -2, money: -300 } },
  { id: 'self', label: '나 돌보기', hint: '잠, 운동, 상담에 시간을 써요. 몸과 마음이 덜 닳아요.', fx: { mind: 4, body: 2, skill: -1, money: -200 } },
  { id: 'team', label: '동료와 함께', hint: '동기·선배와 서로 버팀목이 돼요. 함께 버티는 날이 늘어요.', fx: { mind: 1 }, mates: 2 },
  { id: 'home', label: '집과 가족', hint: '근무 밖의 삶에 마음을 둬요. 가족과 보내는 시간이 늘어요.', fx: { mind: 2, skill: -1 }, family: 1.5 },
];

// 간호 면허로 갈 수 있는 병원 밖의 일. pay는 그 나라 간호사 월급 대비 배수, load는 한 해에 닳는 마음.
// 근거(2026.12 대조): 교수 0.9 — 미국 간호대 교원 중위 $82,000 vs 교원 아닌 간호사 $114,000(NCSBN 2024), 석사 교수 평균 $82,762 vs 간호사 중위 $93,600(AACN·BLS).
// 임상연구 0.85 — 미국 CRA 중위 약 $68,000~76,000(Salary.com·Payscale) vs 간호사 $93,600. 공공 0.8 — 한국 8급 1호봉 본봉 약 191만 원+수당 vs 간호사 월평균 303만 원.
// 보건교사·보험심사·NGO·다른 일의 배수와 복귀 확률은 전국 자료를 찾지 못한 대략값.
const JOBS = {
  school: { label: '보건교사', pay: 0.9, load: 3, back: 0.08, start: '학교 보건실로 옮겼어요. 밤 근무가 없어졌어요.', days: ['보건실 앞에 아이들이 줄을 섰어요.', '쓰러진 학생을 혼자 맡았어요. 구급차가 오기까지 10분이 길었어요.', '성교육과 금연 교육을 맡았어요.'] },
  review: { label: '보험심사·병원 행정', pay: 0.95, load: 3, back: 0.08, start: '진료 기록을 읽고 보험 청구를 따지는 자리로 옮겼어요. 이제 환자 대신 서류를 봐요.', days: ['삭감된 청구서를 다시 썼어요.', '병동 시절의 감이 서류 속 빈틈을 찾게 해 줬어요.'] },
  pharma: { label: '제약회사·임상연구', pay: 0.85, load: 4, back: 0.04, need: (l) => l.skill >= 35, start: '제약회사의 임상연구 자리로 옮겼어요. 병원을 오가며 시험 자료를 챙겨요.', days: ['맡은 임상시험 하나가 승인을 받았어요.', '출장이 잦아졌어요.', '시험에 참여한 환자들의 기록을 몇 주 동안 맞췄어요.'] },
  public: { label: '보건소·공공 보건', pay: 0.8, load: 3, back: 0.06, start: '보건소에서 일하게 됐어요. 예방접종과 방문 간호를 맡아요.', days: ['혼자 사는 어르신 댁을 돌며 혈압을 쟀어요.', '감염병이 돌 때 선별진료소를 맡았어요.', '예방접종 날 아이들이 울었어요.'] },
  prof: { label: '간호대학 교수', pay: 0.9, load: 4, back: 0, need: (l) => l.flags.degree, start: '간호대학 교수가 됐어요. 이제 병동에 나갈 학생들을 가르쳐요.', days: ['제자가 첫 근무를 마치고 연락해 왔어요.', '실습 병원에서 학생들을 지도했어요.', '논문 마감에 밤을 새웠어요.'] },
  ngo: { label: '국제기구·NGO 보건 사업', pay: 2.5, load: 5, back: 0.1, need: (l) => COUNTRIES[l.country].pay < 600, start: '국제 NGO의 보건 사업에 들어갔어요. 월급은 병원보다 많지만 사업이 끝나면 일도 끝나요.', days: ['멀리 떨어진 마을에서 산모 교육을 했어요.', '후원이 끊겨 사업 하나가 문을 닫았어요.', '예방접종 캠페인을 이끌었어요.'] },
  other: { label: '간호와 상관없는 일', pay: 0.75, load: 4, back: 0.05, start: '간호와 상관없는 일을 시작했어요. 면허는 서랍에 남았어요.', days: ['새 일에서도 사람 얼굴빛부터 살피는 버릇은 남았어요.', '길에서 쓰러진 사람을 보자 몸이 먼저 움직였어요.', '명절마다 친척들이 아픈 데를 물어봤어요.'] },
  home: { label: '쉬며 가족 돌보기', pay: 0, load: 0, back: 0.2, start: '일을 쉬고 집과 가족을 돌보기로 했어요.', days: ['가족의 진료에 따라가 의사 말을 풀어 줬어요.', '아이 숙제를 봐 줬어요.'] },
};
const ASIDE = ['prof', 'ngo', 'pharma', 'review', 'school', 'public'];

const SOURCES = [
  'WHO, State of the World\'s Nursing 2025 — 세계 간호사 약 2,980만 명(2023), 부족 약 580만 명',
  '세계은행 WDI SH.MED.NUMW.P3 — 인구 1천 명당 간호·조산 인력(2018~2023 최신값)',
  '각국 급여: 일본 賃金構造基本統計調査 2023, 한국 고용보험 월평균보수 2023, 독일 BA Entgeltatlas, 프랑스 FPH 급여표 2024, 브라질 CAGED, 케냐 카운티 급여표, 방글라데시 공무원 급여표, 에티오피아 공무원 급여표 등',
  'Shen 외 (2020) — 중국 대형 종합병원 간호사 1인당 환자 수; 인도 SIU 기준과 델리 민간병원 WHO 연구',
  '병원 밖의 길: NCSBN 2024 전국 간호인력 조사, AACN 간호대 교원 급여, 대한간호협회 간호인력취업교육센터(2022), 재취업 간호사 추적 연구(2015)',
  'GAStat 2023 — 사우디 간호사 213,110명 중 사우디 국적 94,021명',
  'US BLS, Occupational Employment and Wages 2024 — 등록간호사 연봉',
  'NHS Agenda for Change 2024/25 급여표',
  '中国 国家卫生健康委员会 2023 통계공보 — 등록 간호사 수',
  '日本 厚生労働省 衛生行政報告例(2022)',
  'Nursing and Midwifery Council of Nigeria (2024년 2월 발표)',
  '병원간호사회 병원간호인력 배치현황 실태조사(대한간호협회 분석) — 신규 간호사 1년 내 사직률',
  'NMC 등록 자료 2022–23 — 새 등록자 52,148명 중 25,006명이 해외 교육',
  'Philippines DBM 급여표 — Nurse I(SG-15)',
  'Lei 14.434/2022 (브라질 간호 최저임금), Ségur de la santé (2020)',
  'KHN·Guardian, Lost on the Job (2021) — 미국 의료인 코로나 사망',
  'Aiken 외, Lancet (2014) — 환자 1명 증가당 사망 위험 7%, 학사 간호사 10% 증가당 7% 감소',
];

const TOTAL_NURSES = 29800000;

// 이름(여/남/성)과 도시. 간호사의 약 85%가 여성이라(WHO, 2025) 성별도 그 비율로 정한다.
const PEOPLE = {
  CN: { f: ['Li Na', 'Wang Fang', 'Zhang Min', 'Liu Ying'], m: ['Chen Hao', 'Zhao Lei'], c: ['베이징', '상하이', '청두', '우한', '광저우'] },
  US: { f: ['Jessica Miller', 'Ashley Johnson', 'Maria Garcia', 'Emily Davis'], m: ['Michael Brown', 'David Wilson'], c: ['휴스턴', '시카고', '로스앤젤레스', '애틀랜타', '피닉스'] },
  IN: { f: ['Anjali Nair', 'Priya Thomas', 'Sneha Kumari', 'Divya Menon'], m: ['Jibin Joseph', 'Rahul Verma'], c: ['코치', '델리', '뭄바이', '벵갈루루', '파트나'] },
  BR: { f: ['Ana Souza', 'Juliana Lima', 'Fernanda Silva', 'Camila Santos'], m: ['Lucas Oliveira', 'Rafael Costa'], c: ['상파울루', '헤시피', '살바도르', '벨루오리존치'] },
  JP: { f: ['Sato Yui', 'Suzuki Mai', 'Takahashi Aya', 'Tanaka Haruka'], m: ['Ito Kenta', 'Watanabe Sho'], c: ['도쿄', '오사카', '센다이', '후쿠오카'] },
  RU: { f: ['Olga Ivanova', 'Natalia Smirnova', 'Elena Kuznetsova', 'Irina Popova'], m: ['Sergei Volkov', 'Dmitri Sokolov'], c: ['모스크바', '노보시비르스크', '예카테린부르크', '카잔'] },
  DE: { f: ['Julia Schmidt', 'Anna Müller', 'Laura Fischer', 'Sarah Weber'], m: ['Jonas Becker', 'Lukas Wagner'], c: ['베를린', '함부르크', '쾰른', '라이프치히'] },
  UK: { f: ['Emma Taylor', 'Sophie Evans', 'Chloe Roberts', 'Grace Walker'], m: ['James Wright', 'Daniel Hughes'], c: ['런던', '맨체스터', '버밍엄', '글래스고'] },
  FR: { f: ['Camille Martin', 'Léa Bernard', 'Manon Dubois', 'Chloé Petit'], m: ['Thomas Moreau', 'Nicolas Laurent'], c: ['파리', '리옹', '마르세유', '릴'] },
  ID: { f: ['Siti Rahayu', 'Dewi Lestari', 'Rina Wati', 'Putri Ayu'], m: ['Agus Santoso', 'Budi Hartono'], c: ['자카르타', '수라바야', '반둥', '마카사르'] },
  MX: { f: ['Guadalupe Hernández', 'María López', 'Alejandra Ruiz', 'Sofía Torres'], m: ['José Martínez', 'Luis Ramírez'], c: ['멕시코시티', '과달라하라', '몬테레이', '티후아나'] },
  PH: { f: ['Maria Santos', 'Kristine Reyes', 'Jasmine Cruz', 'Angelica Bautista'], m: ['Mark Dela Cruz', 'John Villanueva'], c: ['마닐라', '세부', '일로일로', '다바오'] },
  NG: { f: ['Chiamaka Okafor', 'Aisha Bello', 'Funmilayo Adeyemi', 'Blessing Eze'], m: ['Emeka Nwosu', 'Ibrahim Musa'], c: ['라고스', '이바단', '에누구', '카노'] },
  KR: { f: ['김지영', '이서연', '박민지', '최유진'], m: ['정우진', '강민수'], c: ['서울', '부산', '대구', '광주', '대전'] },
  EG: { f: ['Fatma Hassan', 'Mona Ali', 'Heba Mahmoud', 'Nour Ibrahim'], m: ['Ahmed Saeed', 'Mohamed Fathy'], c: ['카이로', '알렉산드리아', '아시우트', '탄타'] },
  SA: { f: ['Nora Al-Qahtani', 'Reem Al-Harbi', 'Amal Al-Otaibi', 'Sara Al-Ghamdi'], m: ['Fahad Al-Dosari', 'Khalid Al-Shehri'], c: ['리야드', '제다', '담맘'] },
  ET: { f: ['Selamawit Tesfaye', 'Hiwot Bekele', 'Meron Alemu', 'Tigist Haile'], m: ['Dawit Girma', 'Abebe Kebede'], c: ['아디스아바바', '바히르다르', '아와사', '메켈레'] },
  PK: { f: ['Ayesha Khan', 'Saima Bibi', 'Nadia Iqbal', 'Rabia Malik'], m: ['Bilal Ahmed', 'Imran Shah'], c: ['라호르', '카라치', '페샤와르', '라왈핀디'] },
  BD: { f: ['Nasrin Akter', 'Shirin Begum', 'Taslima Khatun', 'Rina Das'], m: ['Rafiq Islam', 'Kamal Hossain'], c: ['다카', '치타공', '실헷', '라지샤히'] },
  KE: { f: ['Wanjiru Kamau', 'Achieng Otieno', 'Faith Mutua', 'Mercy Chebet'], m: ['Brian Kiprop', 'Kevin Omondi'], c: ['나이로비', '키수무', '몸바사', '엘도레트'] },
};

// 경력 몇 년째에 기록에 끼워 넣는 사실 한 줄
const FACTS = {
  1: (l) => l.home === 'KR' ? '2022년 한국 신규 간호사의 57.4%가 1년 안에 첫 병원을 떠났어요(병원간호사회 조사).' : '많은 나라에서 신규 간호사의 상당수가 첫 해 안에 첫 직장을 떠나요.',
  3: () => '세계 간호사 7명 중 약 1명은 태어나거나 교육받은 나라가 아닌 곳에서 일해요(WHO, 2025).',
  10: () => '세계에는 2023년 기준 간호사가 약 580만 명 부족했고, 2030년에는 부족분의 약 70%가 아프리카와 동지중해 지역에 몰릴 전망이에요(WHO, 2025).',
  20: () => '병동 간호사 한 명이 맡는 환자가 한 명 늘 때마다 입원 환자의 30일 내 사망 위험이 약 7% 높아졌다는 연구가 있어요(Aiken 외, 2014).',
};

function rnd(rng) { return rng(); }
function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }
function clamp(v) { return Math.max(0, Math.min(100, v)); }

// skip: 이번에는 뽑지 않을 나라들(다 빠지면 전체에서 뽑는다). 남은 나라끼리는 인력 수 비례 그대로.
function pickCountry(rng, skip) {
  rng = rng || Math.random;
  let keys = Object.keys(COUNTRIES).filter(k => !(skip || []).includes(k));
  if (!keys.length) keys = Object.keys(COUNTRIES);
  let t = keys.reduce((s, k) => s + COUNTRIES[k].w, 0) * rng();
  for (const k of keys) { t -= COUNTRIES[k].w; if (t < 0) return k; }
  return keys[keys.length - 1];
}

function newLife(rng, code) {
  rng = rng || Math.random;
  code = code || pickCountry(rng);
  const age = 21 + Math.floor(rng() * 4);
  const start = 1985 + Math.floor(rng() * 36); // 1985~2020 사이에 첫 근무
  const p = PEOPLE[code], female = rng() < 0.85;
  return {
    name: pick(female ? p.f : p.m, rng), female, city: pick(p.c, rng),
    license: code + '-' + start + '-' + String(Math.floor(rng() * 1e6)).padStart(6, '0'),
    hist: [],
    home: code, country: code, migrant: false, path: [code],
    age, year: start, startAge: age,
    body: 85, mind: 78, skill: 8, money: 0, payMul: 1,
    dept: null, manager: false, studied: false, married: false, kids: 0,
    hospitals: 1, out: null, jobs: [], backAsks: 0,
    emigTries: 0, emigBlockUntil: 0, shifts: 0, patients: 0,
    over: false, endReason: null, flags: {}, log: [],
  };
}

function focus(life) { return FOCUS.find(f => f.id === life.focus) || FOCUS[0]; }
function perShift(life) { return Math.max(1, Math.round(cty(life).ratio * dept(life).r)); }
function cty(life) { return COUNTRIES[life.country]; }
function dept(life) { return DEPTS.find(d => d.id === life.dept) || DEPTS[0]; }
function monthlyPay(life) {
  if (life.out) return Math.round(cty(life).pay * JOBS[life.out].pay * (life.migrant ? life.migStart : 1));
  const base = cty(life).pay * (life.migrant ? life.migStart : 1) * (dept(life).pay || 1);
  const seniority = Math.min(1.3, 0.85 + 0.015 * (life.age - life.startAge)); // pay는 경력 중간값: 신규 0.85배 → 30년차 1.3배
  return Math.round(base * seniority * life.payMul * (life.manager ? 1.2 : 1));
}

function applyFx(life, fx) {
  if (!fx) return;
  if (fx.mind) life.mind = clamp(life.mind + fx.mind);
  if (fx.body) life.body = clamp(life.body + fx.body);
  if (fx.skill) life.skill = clamp(life.skill + fx.skill);
  if (fx.money) life.money += fx.money;
  if (fx.payUp) life.payMul *= 1 + fx.payUp;
  if (fx.emigBlock) life.emigBlockUntil = life.year + 2;
}

// 결정: { id, q, options:[{label, hint}] }
function startDecision() {
  return { id: 'dept', q: '첫 발령. 어디서 일할까요?', ev: '부서마다 한 근무에 맡는 환자 수, 폭력을 겪을 위험, 배우는 속도가 달라요. 많은 병원에서는 신규 간호사가 부서를 고르지 못하고 배정받아요.',
    options: DEPTS.map(d => ({ label: d.label })) };
}

function family(life, rng, f, say) {
  if (!life.married && life.age >= 24 && life.age <= 38 && rng() < 0.11 * (f.family || 1)) { life.married = true; say(life.out ? '결혼했어요.' : '결혼했어요. 근무표를 맞추느라 쉬는 날이 엇갈렸어요.'); applyFx(life, { mind: 5 }); }
  if (life.married && life.kids < 3 && life.age >= 25 && life.age <= 40 && rng() < 0.12 * (f.family || 1)) { life.kids++; say(life.kids === 1 ? '아이가 태어났어요.' : '아이가 한 명 더 생겼어요.'); applyFx(life, { mind: 3 }); if (life.kids === 1 && !life.manager && !life.out) life.flags.kid = true; }
}

function outDecision(life, rng, canStay) {
  const open = ASIDE.filter(k => !JOBS[k].need || JOBS[k].need(life));
  const ids = [];
  while (ids.length < 3 && open.length) ids.push(open.splice(Math.floor(rng() * open.length), 1)[0]);
  ids.push('other', 'home');
  life.flags.outOpts = ids; life.flags.outStay = canStay;
  const kr = life.country === 'KR';
  return { id: 'out', q: canStay ? '병원 밖에서 일해 보지 않겠냐는 제안을 받았어요.' : '병원을 떠나기로 했어요. 다음엔 무엇을 할까요?',
    ev: kr ? '대한간호협회 집계로 한국 활동 간호사의 약 15.8%가 대학·보험사·연구소·제약회사처럼 임상 밖에서 일해요. 면허를 가진 사람 가운데 의료기관에서 일하는 사람은 절반 남짓이에요.'
      : '많은 나라에서 간호 면허를 가진 사람의 상당수가 병원 밖에서 일하거나 일을 쉬고 있어요. 어떤 길이 열려 있는지는 학위와 경력, 나라에 따라 달라요.',
    options: ids.map(k => ({ label: JOBS[k].label + (JOBS[k].pay ? ` — 월급 약 $${Math.round(cty(life).pay * JOBS[k].pay * (life.migrant ? life.migStart : 1)).toLocaleString('en-US')}` : ' — 수입 없음') })).concat(canStay ? [{ label: '그래도 병원에 남는다' }] : []) };
}

// 병원 밖에서 보내는 한 해
function outYear(life, rng) {
  const lines = [], say = (t) => lines.push(t), j = JOBS[life.out], f = focus(life);
  life.money += Math.round(monthlyPay(life) * 12 * (life.kids ? 0.08 : 0.15));
  life.mind = clamp(life.mind - j.load + 4);
  life.body = clamp(life.body - (life.age > 45 ? 0.8 : 0.2));
  life.skill = clamp(life.skill - 2); // 병상의 감은 조금씩 무뎌진다
  applyFx(life, { mind: f.fx.mind, body: f.fx.body });
  if (rng() < 0.5) say(pick(j.days, rng));
  if (life.year === 2020) say(life.out === 'home' ? '코로나19. 예전 동료들에게서 병원 소식이 들려왔어요.' : '코로나19. 병원 밖에서도 보건 일은 몇 배로 늘었어요.');
  family(life, rng, f, say);
  life.age++; life.year++;
  life.hist.push({ y: life.year - 1, mind: Math.round(life.mind), c: life.country, out: life.out, s: Math.round(life.skill) });
  if (life.body <= 5) return end(life, 'health', lines, '몸이 아파 일을 놓았어요.');
  if (life.age >= cty(life).retire) return end(life, 'retired', lines, `${life.age}세, 마지막 출근을 했어요.`);
  if (life.backAsks < 2 && life.age < cty(life).retire - 3 && rng() < j.back) {
    life.backAsks++;
    return { lines, decision: { id: 'back', q: '예전 병원에서 다시 와 달라고 해요.',
      ev: life.country === 'KR' ? '2022년 간호인력취업교육센터에서 재취업 교육을 받은 유휴 간호사 1,162명 중 758명(약 65%)이 다시 일자리를 찾았어요. 다른 조사에서는 다시 일한 사람의 약 5분의 1이 또 그만뒀어요.' : '미국에서는 2022년 이후 13만 8천여 명이 간호를 떠났지만, 경력 간호사 10만여 명이 다시 돌아왔다는 조사가 있어요(NCSBN 2024).',
      options: [{ label: '병원으로 돌아간다' }, { label: '지금 일을 이어 간다' }] } };
  }
  return { lines };
}

// 한 해를 산다. 돌려주는 값: { lines:[...], decision? }
function stepYear(life, rng) {
  rng = rng || Math.random;
  if (life.out) return outYear(life, rng);
  const lines = [];
  const c = cty(life), d = dept(life);
  const say = (t) => lines.push(t);

  // 근무: 한 해 약 200번, 한 근무에 맡는 환자(부서 반영, 최소 1)
  const perShift = Math.max(1, Math.round(c.ratio * d.r));
  if (!life.manager) { life.shifts += 200; life.patients += 200 * perShift; }
  const pay = monthlyPay(life);
  const save = life.kids ? 0.08 : 0.15;
  life.money += Math.round(pay * 12 * save);

  // 해마다 닳는 것: 환자가 많을수록, 나이가 들수록
  const load = life.manager ? 4 : Math.min(14, 2 + perShift * 0.35) * d.stress;
  life.mind = clamp(life.mind - load + 4); // 쉬는 날의 회복 4
  life.body = clamp(life.body - (life.age > 45 ? 1.2 : 0.4) - (life.manager ? 0 : 0.4));
  life.skill = clamp(life.skill + (life.age - life.startAge < 10 ? 6 : 2) * d.learn);
  const f = focus(life);
  applyFx(life, f.fx);

  // 실제 사건
  for (const h of (HISTORY[life.country] || [])) {
    if (h.y === life.year) {
      say(h.t); applyFx(life, h.fx);
      if (h.strike) life.flags.strike = true;
    }
  }
  if (life.year === 2020) {
    say('코로나19. 보호구가 모자란 날도 있었어요.');
    applyFx(life, { mind: -10, body: -4 });
    if (rng() < 0.3) { say('당신도 감염됐어요. 2주 뒤 병동으로 돌아왔어요.'); applyFx(life, { body: -6 }); }
  }
  if (life.year === 2021 && COVID_DEATH_HEAVY.includes(life.country) && rng() < 0.15) {
    say('함께 일하던 동료 한 명을 코로나로 잃었어요.'); applyFx(life, { mind: -10 });
  }

  // 흔한 일들 (확률은 대략: 바늘 손상 연 약 1할, 폭언은 흔하고 폭행은 드물지 않다)
  if (!life.manager && rng() < 0.08) { say('주삿바늘에 찔렸어요. 검사 결과가 나올 때까지 몇 주를 기다렸어요.'); applyFx(life, { mind: -4 }); }
  if (rng() < 0.3 * d.viol) { say(pick(['보호자에게 고성을 들었어요.', '환자에게 욕설을 들었어요.', '\'간호사가 뭘 알아\'라는 말을 들었어요.'], rng)); applyFx(life, { mind: -3 }); }
  if (rng() < 0.04 * d.viol) { say('환자에게 맞았어요. 보고서를 썼지만 달라진 것은 없었어요.'); applyFx(life, { mind: -7, body: -4 }); }
  if (rng() < 0.03 + Math.max(0, life.age - 40) * 0.006) { say('환자를 옮기다 허리를 다쳤어요.'); applyFx(life, { body: -5 }); }
  if (!life.manager && life.dept !== 'or' && rng() < 0.35) say(pick(['밤 근무 중에 한 사람의 마지막 숨을 지켰어요.', '가족이 오기 전에 떠난 환자의 손을 잡고 있었어요.'], rng));
  if (rng() < 0.22 * (f.thanks || 1)) { say(pick(['퇴원한 환자가 손편지를 두고 갔어요.', '당신이 살린 아이의 엄마가 이름을 기억해 줬어요.', '오랜 환자가 \'선생님 덕분\'이라고 했어요.'], rng)); applyFx(life, { mind: 6 }); }
  if (rng() < 0.18 * (f.mates || 1)) { say(pick(['동기들과 새벽에 라면을 먹으며 버텼어요.', '선배가 대신 콜벨을 받아 줬어요.'], rng)); applyFx(life, { mind: 4 }); }
  if (!life.manager && rng() < 0.12) { say('밤 근무가 이어져 잠이 오지 않았어요.'); applyFx(life, { body: -2 }); }
  family(life, rng, f, say);
  if (!life.manager && life.skill > 55 && rng() < 0.1) { life.payMul *= 1.08; say('책임간호사가 됐어요.'); }

  const fact = FACTS[life.age - life.startAge + 1];
  if (fact) say('※ ' + fact(life));
  life.age++; life.year++;
  life.hist.push({ y: life.year - 1, mind: Math.round(life.mind), c: life.country, h: life.hospitals, s: Math.round(life.skill), d: life.manager ? 'mgr' : life.dept });

  // 끝나는 길
  if (life.body <= 5) return end(life, 'health', lines);
  if (life.age >= c.retire) return end(life, 'retired', lines);
  if (rng() < 0.012 + (life.age - life.startAge < 3 ? 0.04 : 0) + (life.flags.backYear && life.year - life.flags.backYear < 3 ? 0.07 : 0)) return { lines, decision: outDecision(life, rng, true) };

  // 결정
  if (life.flags.strike) { life.flags.strike = false; return { lines, decision: { id: 'strike', q: '동료들이 파업에 나서요. 어떻게 할까요?', ev: '많은 나라에서 간호사 파업 중에도 중환자실·응급실 같은 필수 인력은 법이나 합의로 남겨 둬요.', options: [{ label: '피켓을 든다' }, { label: '병동을 지킨다' }] } }; }
  if (life.mind < 25) return { lines, decision: { id: 'burnout', q: '몸과 마음이 바닥났어요. 어떻게 할까요?', ev: '번아웃은 간호사가 일을 떠나는 흔한 이유예요. 휴직할 여유가 있는지는 나라와 병원에 따라 달라요.', options: [{ label: '휴직하고 쉰다' }, { label: '부서를 옮긴다' }, { label: '간호를 그만둔다' }, { label: '그냥 버틴다' }] } };
  const yr = life.age - life.startAge;
  const pMove = yr === 1 ? (life.country === 'KR' ? 0.5 : 0.22) : (life.mind < 45 ? 0.15 : 0.05);
  if (!life.manager && rng() < pMove) {
    return { lines, decision: { id: 'move', q: yr === 1 ? '첫 병원 1년. 다른 병원으로 옮길까요?' : '다른 병원에서 오라는 연락이 왔어요.',
      ev: life.country === 'KR' ? '2022년 한국 신규 간호사의 57.4%가 1년 안에 첫 병원을 떠났어요(병원간호사회 조사).' : '미국 병원 간호사는 2024년 한 해에 16.4%가 일하던 병원을 떠났고, 새로 들어온 간호사는 그보다 훨씬 많이 떠나요(NSI 보고서).',
      options: [{ label: '더 작은 병원으로 옮긴다' }, { label: '더 큰 병원으로 옮긴다' }, { label: '지금 병원에 남는다' }] } };
  }
  const h = COUNTRIES[life.home];
  if (!life.migrant && h.emig && life.age >= 24 && life.age <= 38 && life.year >= life.emigBlockUntil && life.emigTries < 2 && rng() < h.emig * 0.25) {
    const to = pick(h.dest, rng); life.flags.offer = to;
    return { lines, decision: { id: 'emig', q: `${COUNTRIES[to].name}에서 간호사를 구한대요.`, ev: `가는 길: ${MIGRATION[to].hurdle}. WHO는 간호사가 부족한 나라에서 적극적으로 데려오는 채용을 자제하라고 권고해요.`, options: [{ label: '떠나 본다' }, { label: '남는다' }] } };
  }
  if (life.flags.kid) { life.flags.kid = false; return { lines, decision: { id: 'kid', q: '아이가 태어났어요. 교대 근무를 어떻게 할까요?', ev: '야간을 포함한 교대 근무는 수면과 건강에 부담이 커요. 육아휴직을 실제로 쓸 수 있는지는 나라와 병원마다 크게 달라요.', options: [{ label: '육아휴직을 쓴다' }, { label: '낮 근무 자리로 옮긴다' }, { label: '교대 근무를 이어 간다' }] } }; }
  if (!life.studied && life.age >= 27 && life.age <= 40 && rng() < 0.08) { life.studied = true; return { lines, decision: { id: 'study', q: '일하면서 대학원(전문간호사 과정)에 갈 수 있어요.', ev: '학사 학위를 가진 간호사 비율이 10% 높을 때 입원 환자 사망 위험이 약 7% 낮았다는 연구가 있어요(Aiken 외, 2014).', options: [{ label: '간다' }, { label: '지금은 아니다' }] } }; }
  if (!life.manager && !life.flags.mgr && life.age >= 45 && life.skill > 60) { life.flags.mgr = true; return { lines, decision: { id: 'mgr', q: '수간호사 자리를 제안받았어요.', ev: '수간호사는 직접 간호 대신 근무표, 빈자리 채우기, 사고 보고, 신규 교육을 맡아요.', options: [{ label: '맡는다' }, { label: '현장에 남는다' }] } }; }
  return { lines };
}

function choose(life, decision, i, rng) {
  rng = rng || Math.random;
  const lines = [];
  const say = (t) => lines.push(t);
  switch (decision.id) {
    case 'dept': life.dept = DEPTS[i].id; life.flags.firstDept = life.flags.firstDept || life.dept; say(`${DEPTS[i].label}에 발령받았어요.`); break;
    case 'strike':
      if (i === 0) { say('피켓을 들었어요. 몇 달 뒤 월급이 조금 올랐어요.'); applyFx(life, { payUp: 0.05, mind: 2 }); }
      else { say('병동을 지켰어요. 그날 환자는 평소보다 많았어요.'); applyFx(life, { mind: -3 }); }
      break;
    case 'burnout':
      if (i === 0) { say('휴직했어요. 모아 둔 돈으로 몇 달을 쉬었어요.'); life.money = Math.round(life.money * 0.8); applyFx(life, { mind: 35, body: 8 }); }
      else if (i === 1) { life.dept = life.dept === 'comm' ? 'ward' : 'comm'; say(`${dept(life).label}로 옮겼어요.`); applyFx(life, { mind: 20 }); }
      else if (i === 2) { say('병원을 떠나기로 했어요.'); return { lines, decision: outDecision(life, rng, false) }; }
      else { say('버텼어요. 쉬는 날에는 잠만 잤어요.'); applyFx(life, { mind: 8, body: -6 }); }
      break;
    case 'emig': {
      const to = life.flags.offer, m = MIGRATION[to];
      if (i === 1) { say('남기로 했어요.'); break; }
      life.emigTries++;
      if (rng() < m.success * (0.7 + life.skill / 200)) {
        life.country = to; life.migrant = true; life.migStart = m.start; life.path.push(to); life.dept = 'ward';
        say(`${COUNTRIES[to].name}에 도착했어요. 월급은 몇 배가 됐지만 말이 서툴러 처음엔 혼자 우는 날이 많았어요.`);
        applyFx(life, { mind: -10, money: -1500 });
      } else {
        say('시험과 서류에 1년을 쏟았지만 이번에는 길이 열리지 않았어요. 학원비와 수수료가 남았어요.');
        applyFx(life, { mind: -8, money: -1200 });
      }
      break;
    }
    case 'study':
      if (i === 0) { life.flags.degree = true; say('밤 근무 뒤에 강의를 들었어요. 2년 뒤 학위를 받았어요.'); applyFx(life, { skill: 18, mind: -8, money: -3000, payUp: 0.12 }); }
      else say('지금은 아니라고 했어요.');
      break;
    case 'kid':
      if (i === 0) { say('육아휴직을 1년 썼어요. 돌아오니 병동의 절반이 모르는 얼굴이었어요.'); applyFx(life, { mind: 12, money: -2000 }); }
      else if (i === 1) { say('외래로 옮겼어요. 밤 근무가 없어진 대신 월급이 줄었어요.'); applyFx(life, { mind: 8, body: 4, payUp: -0.1 }); }
      else { say('교대 근무를 이어 갔어요. 아이는 할머니 손에서 컸어요.'); applyFx(life, { mind: -6 }); }
      break;
    case 'move':
      if (i === 2) { say('남기로 했어요.'); break; }
      life.hospitals++;
      if (i === 0) { say('규모가 작은 병원으로 옮겼어요. 월급은 조금 줄었지만 새 출발이 숨을 돌리게 했어요.'); life.payMul *= 0.94; applyFx(life, { mind: 10 }); }
      else { say('더 큰 병원으로 옮겼어요. 배울 것도, 할 일도 많아졌어요.'); life.payMul *= 1.06; applyFx(life, { mind: 3, skill: 4 }); }
      break;
    case 'out': {
      const k = life.flags.outOpts[i];
      if (!k) { say('병원에 남기로 했어요.'); break; }
      life.out = k; life.jobs.push(k); life.manager = false;
      say(JOBS[k].start); applyFx(life, { mind: 12 });
      break;
    }
    case 'back':
      if (i === 1) { say('지금 일을 이어 가기로 했어요.'); break; }
      life.out = null; life.dept = 'ward'; life.hospitals++; life.flags.backYear = life.year;
      say('병동으로 돌아왔어요. 바뀐 전산과 약 이름을 다시 익히느라 몇 달이 걸렸어요.'); applyFx(life, { mind: -4, skill: -5 });
      break;
    case 'mgr':
      if (i === 0) { life.manager = true; say('수간호사가 됐어요. 이제 근무표와 빈자리가 당신의 일이에요.'); }
      else say('침대 곁에 남기로 했어요.');
      break;
  }
  return { lines };
}

function end(life, reason, lines, text) {
  life.over = true; life.endReason = reason;
  if (text) lines.push(text);
  else if (reason === 'retired') lines.push(`${life.age}세, 마지막 근무를 마쳤어요.`);
  else if (reason === 'health') lines.push('몸이 더는 교대 근무를 버티지 못했어요. 병원을 떠났어요.');
  return { lines };
}

function summary(life) {
  const years = life.age - life.startAge;
  return {
    years,
    shifts: life.shifts,
    perShift: life.shifts ? Math.round(life.patients / life.shifts) : 0,
    path: life.path.map(k => COUNTRIES[k].name),
    money: life.money,
    reason: life.endReason,
    clinical: life.hist.filter(h => !h.out).length,
    jobs: life.jobs.map(k => JOBS[k].label),
    out: life.out ? JOBS[life.out].label : null,
    hospitals: life.hospitals,
  };
}

// 결정을 무작위로 내리며 끝까지 산다(동기들과 시험에서 씀)
function autoLife(rng, code) {
  rng = rng || Math.random;
  const life = newLife(rng, code);
  const pickI = (d) => Math.floor(rng() * d.options.length);
  const d0 = startDecision(); choose(life, d0, pickI(d0), rng);
  while (!life.over) {
    let d = stepYear(life, rng).decision;
    while (d && !life.over) d = choose(life, d, pickI(d), rng).decision; // 결정이 다음 결정을 부를 수 있다
  }
  return life;
}

// 같은 나라에서 시작한 간호사 n명 가운데 경력 k년차에 아직 간호를 하는 비율(이 시뮬레이션 기준)
function retention(code, n, rng) {
  const out = new Array(46).fill(0);
  for (let i = 0; i < n; i++) { const l = autoLife(rng, code); for (let k = 0; k < 46; k++) if (l.hist[k] && !l.hist[k].out) out[k]++; }
  return out.map(v => v / n);
}

const api = { JOBS, FOCUS, retention, perShift, COUNTRIES, MIGRATION, HISTORY, DEPTS, SOURCES, TOTAL_NURSES, PEOPLE, autoLife, pickCountry, newLife, stepYear, choose, startDecision, monthlyPay, summary };
if (typeof module !== 'undefined') module.exports = api; else root.Nurse = api;
})(this);
