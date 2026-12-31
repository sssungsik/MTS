/* ===== 직접 고치는 설정 ===== */

export const SITE = { name: '성식증권', desc: '증권앱 개발자 최성식의 기술노트', email: 'sungsik97@naver.com' }
export const BLOG = 'https://sssungsik.tistory.com'

/** 시세, 조회수 파일이 있는 곳. sssungsik.github.io 저장소의 stocks.yml, visitors.yml 이 갱신한다 */
export const DATA = 'https://sssungsik.github.io'

/** 블로그 글 대신 이 사이트의 화면을 여는 글: 글 번호 -> 화면 */
export const SCREENS: Record<number, string> = { 213: '/tax' }

/** 메뉴 항목. [이름, 글 번호]는 블로그 글, [이름, 주소]는 이 사이트의 화면, 이름만 쓰면 준비중이라 숨긴다. '# 이름'은 중간 제목 */
export type MenuItem = string | [name: string, to: number | string]
export type MenuTab = [name: string, groups: [name: string, items: MenuItem[]][]]

/** 첫 번째 탭에는 블로그 분류가 자동으로 들어간다 */
export const MENUS: MenuTab[] = [
  ['개발', []],
  ['주식', [
    ['나의 주식', [['관심종목', '/?pane=stocks'], ['관심종목 브리핑', '/explore']]],
    ['종목 정보', [['차트', '/now?tab=chart'], ['종목요약', '/now?tab=info'], ['시세', '/now?tab=daily'], ['공시', '/now?tab=filing'], ['배당', '/now?tab=dividend']]],
  ]],
  ['상품', [
    ['펀드', [['펀드란?', 210]]],
    ['ELS/DLS', [['ELS/DLS란?', 214]]],
    ['채권', ['장내채권이란?', '장외채권이란?']],
    ['예수금/RP', ['원화RP란?', '외화RP란?']],
    ['신탁', ['신탁이란?']],
  ]],
  ['절세/연금', [
    ['절세', ['절세상품 안내']],
    ['ISA', ['ISA란?']],
    ['RIA', ['RIA란?']],
    ['개인연금', ['연금저축이란?']],
    ['퇴직연금', ['퇴직연금이란?', 'IRP란?', 'DC란?', 'DB란?', '디폴트옵션이란?', '# 퇴직연금 시뮬레이션', ['퇴직소득세 계산기', 213]]],
  ]],
]
/** 이 분류의 글은 '상품'과 '절세/연금' 탭에서 보여 주므로 '개발' 탭에서는 뺀다 */
export const PRODUCT_GROUP = '금융상품'
/** '개발' 탭에서 맨 위에 둘 분류와 숨길 분류. 이름의 앞부분만 써도 된다. 숨겨도 검색으로는 찾을 수 있다 */
export const MENU_FIRST = ['프론트엔드']
export const MENU_HIDE = ['메모', '일상', '코딩테스트']

/** 새 글 점을 보여 줄 기간(일). 0이면 표시하지 않는다 */
export const NEW_DAYS = 7
/** 오른쪽 위 지수를 바꿔 보여 주는 간격(초). 0이면 지수를 보여 주지 않는다 */
export const TICKER_SEC = 3.5
/** 실시간 코인 시세(업비트). 끄려면 null */
export const COIN: { code: string; name: string } | null = { code: 'KRW-BTC', name: '비트코인' }
