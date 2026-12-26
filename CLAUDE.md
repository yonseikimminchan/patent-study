# 작업 안내 (클로드용)

변리사 1차 학습실. 원본 하나(`src/index.html` + `data/`)로 **클로드 아티팩트**와 **설치형 웹앱**을 함께 낸다. 답은 한국어로 하고, 더 넣을 것이 보이면 사용자에게 물어본다.

- 아티팩트: https://claude.ai/artifact/W63b5c2kC6BcKtZDkCmUZa (slug `eb8d55aa-f346-499f-94db-a6d59b06089d`, 공개, 제목 「변리사 1차 法 학습실」)
- 앱: https://yonseikimminchan.github.io/patent-study/ (이 저장소 main 브랜치 맨 위를 GitHub Pages가 배포. push 뒤 1~2분)
- 짝이 되는 앱: 공인중개사 동차 학습실 https://yonseikimminchan.github.io/realtor-study/ (다른 저장소, 다른 대화에서 관리)

## 처음 여는 날 할 일 (끝나면 이 절을 지운다)
1. 사용자가 `patent-study` 저장소(Public)를 만들고 Settings → Pages에서 main, /(root)를 고르고, Claude GitHub 앱에 이 저장소 권한을 준다.
2. 이 폴더를 저장소에 올린다. 저장소에 README가 이미 있으면 clone한 뒤 파일을 덮어 넣는다.
3. 앱 주소를 클라우드 브라우저로 열어 화면과 ‘오프라인으로 저장’을 확인한다.
4. 아티팩트에 `src/index.html`을 게시한다. 학습 통계, 기록 옮기기, 풀던 시험 이어 풀기, 자료 출처가 아직 아티팩트에는 없다. 기록 옮기기가 있어야 사용자가 지금까지의 기록을 앱으로 가져갈 수 있다.
5. 공인중개사 앱의 ‘계정 지우기’가 `users/{uid}/pat`도 지우고 안내에 두 앱이 계정을 함께 쓴다고 적혀 있는지 확인한다. 그 앱의 `app/fb.src.js`, `app/me.js`를 고쳐 배포해야 한다.
6. 가입은 사용자가 직접 해 보고 ‘계정에 저장됨’이 뜨는지 알려 달라고 한다. 비밀번호는 받지도 입력하지도 않는다.

## 고치고 내보내기
1. 화면이나 기능은 `src/index.html`, 앱에만 있는 것은 `src/app/`, 자료는 `data/*.json`에서 고친다. 맨 위 `index.html`, `sw.js`, `files.json`, `app.webmanifest`는 만들어지는 파일이다.
2. 새 글자가 들어갔으면 `python3 src/app/fonts.py <npm 폴더>` (준비 명령은 파일 첫머리).
3. `src/app/note.txt`에 이번에 바뀐 점을 한 줄로 쓴다. 앱의 ‘새 내용이 준비됐습니다’ 옆에 나온다.
4. `python3 src/app/build.py` → 시험 → commit, push.
5. 같은 원본을 아티팩트에도 게시한다: `index.html` ← `src/index.html`, 바뀐 `data/` 파일만 함께. 공개 상태는 그대로 둔다(shared_live "public", base_version은 그때의 최신 버전).
6. `src/app/fb.src.js`를 고쳤을 때만 `fb.js`를 다시 만든다: `npm i firebase esbuild` 뒤 `npx esbuild fb.src.js --bundle --minify --format=esm --target=es2020 --outfile=fb.js`.

## 시험 (`src/test`)
- `offline.py`: 저장, 인터넷 끊고 열기, 풀던 시험 이어 풀기, 새 판 받기
- `ui.py`: 360/820/1280px 넘침, 기록 코드, 통계, 아티팩트용 원본
- `sync.py`: 가입, 두 기기 합치기, 다른 계정 분리, 탈퇴. `NO_PROXY=127.0.0.1,localhost`가 필요하다

## 구조
- `src/app/build.py`가 원본의 저장 구간(`store:` ~ `data`)을 `st.js`로 바꾸고 `me.js`(계정·앱 화면, 오프라인 저장), `app.css`를 넣는다. 원본에서 이 표시 주석과 build.py의 `r(...)`가 찾는 글을 바꾸면 빌드가 멈춘다.
- 기록 문서: `prog`{r 회독, f 즐겨찾기, last}, `ox`{지문:[맞힘,틀림,마지막]}, `exam`{회차:{best,last,date,wrong}}, `act`{"날짜|기기":[문제,맞힘,OX,맞힘,회독]}, `n-*` 메모, `g-*` 기출 오답 기록.
- 기기 저장은 localStorage `ptl-*`, 파일은 Cache Storage `ptl-files`, `ptl-meta`. 공인중개사 앱(`rea38-*`)과 주소의 앞부분이 같아 저장 공간을 나눠 쓰므로 접두사를 섞지 않는다.
- 계정은 공인중개사 앱과 같은 Firebase 프로젝트(`realtor-study-c63bb`, 무료 요금제)를 쓴다. 기록은 `users/{uid}/pat/{문서}` = {j: 항목별 [시각, 값], t}. 항목마다 늦게 고친 쪽을 쓰고 횟수와 최고점은 큰 값을 지킨다. 저장은 2분에 한 번까지. `firebase.json`은 공개되는 설정값이며 비밀 키가 아니다. 서비스 계정 키는 저장소에 넣지 않는다.
- 누구나 가입할 수 있다. 운영자 MECHANISM, 문의 mcksignature@gmail.com. 처리 방식이 바뀌면 `me.js`의 개인정보 안내와 시행일도 고친다.

## 내용에서 남은 일
- 실용신안법과 산업재산권 조약은 원문이 없어 출제 포인트만 있다.
- 제62회 1교시 21문항은 정답을 직접 풀이로 정했다. 최종정답 자료를 받으면 대조한다.
- 제59회와 제62회는 문제를 시험지 그림으로 보여 준다. 글로 옮기면 검색과 확대가 쉬워진다.
- 시험 적용 법령과 일정은 제64회 시행계획 공고로 확인한다.
