# 성식증권 (MTS)

증권앱 화면으로 만든 개인 사이트입니다. 주소: https://sssungsik.github.io/MTS/

- **화면**: 홈, 메뉴, 탐색, 현재가, 검색
- **시세**: [sssungsik.github.io](https://github.com/sssungsik/sssungsik.github.io) 저장소가 모은 종가를 읽습니다. 비트코인만 업비트 실시간 시세입니다.
- **글**: 원본은 [티스토리 블로그](https://sssungsik.tistory.com)에 있고, 매일 제목과 요약만 가져옵니다. `content/글번호.html`이 있는 글은 사이트 안에서 바로 읽습니다.

React, TypeScript, Vite로 만들었고 차트는 라이브러리 없이 canvas에 직접 그립니다.

## 실행

```bash
npm install
npm run dev     # 개발 서버
npm run posts   # 블로그 글 목록 새로 읽기
npm run build   # 타입 검사와 배포 파일 만들기
```

메뉴 구성, 이메일, 지수 넘기는 간격 등은 `src/config.ts`에서 바꿉니다. `main`에 push하면 자동으로 배포됩니다.

개인이 만든 사이트이며 금융회사가 아닙니다. 시세는 참고용이고 투자 권유가 아닙니다.
