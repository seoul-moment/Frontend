# Moment Seoul 모바일 웹앱

화면설계서 v4를 구현한 Vue 3 웹앱이다. 화면은 모바일 UI 한 종류만 사용하고, 큰 화면에서도 최대 480px 폭으로 표시한다. 상단 영문 로고와 하단 홈·탐색·글쓰기·설이·MY를 공통으로 사용한다.

## 바로 실행

설치 없이 **moment-seoul.html**을 Chrome/Edge에서 열면 시연 모드가 시작된다. 장소, 게시글, AI 답변은 가상 데이터이며 새로고침하면 변경 내용이 초기화된다.

Node.js 22.12 이상에서 아래 명령을 사용한다. 처음 실행할 때는 `npm install`이 필요하다.

| 명령 | 용도 |
| --- | --- |
| `npm run dev` | 모바일 시연 서버 http://localhost:3000 |
| `npm run dev:api` | 백엔드 연동 개발 서버. /api 요청은 http://127.0.0.1:8080으로 전달 |
| `npm run dev:skeleton` | 게시글/댓글 로딩 테스트 페이지 http://127.0.0.1:3001/dev/skeleton-test.html |
| `npm run skeleton:html` | 서버 없이 열 수 있는 dist-skeleton/skeleton-test.html 생성 |
| `npm run standalone` | 오프라인 단일 HTML 재생성 |
| `npm run build:demo` | dist-demo 생성 |
| `npm run build` | 운영 API용 dist 생성 |
| `npm run preview` | 운영 빌드 미리보기 |

스켈레톤 테스트는 백엔드 없이 동작하며 게시글과 댓글의 지연 시간을 따로 설정할 수 있다. 기본값인 수동 완료 상태에서는 완료 버튼을 누르기 전까지 스켈레톤이 유지된다. `npm run skeleton:html`로 생성한 파일은 브라우저에서 직접 열거나, 기존 개발 서버가 실행 중이면 `http://localhost:3000/dist-skeleton/skeleton-test.html`로 접속해 확인할 수 있다.

운영 빌드의 기본 API 주소는 https://api.momentseoul.site/api/v1 이다. 배포 환경에 맞게 빌드 전에 `VITE_API_URL`로 주소를 지정한다. 운영에서는 HTTPS 또는 localhost에서 브라우저 위치 권한을 허용해야 한다.

## 화면 및 동작

- S00/S01 로그인, 2단계 회원가입, 중복 검사, 원형 프로필 사진 선택(선택사항), 위치 기반 등록 동네
- S02 AI 동네 브리핑, 최신 글·시연 인기순, 빈 상태와 오류, 다음 글
- S03 현재 구 글쓰기·수정, 사진 최대 5장, 업로드 실패 시 오류 팝업 및 첨부 제외, 순서 변경, 24시간 제한
- S04 게시글 상세, 사진 이동, 댓글·답글, 좋아요와 내 글 삭제
- S05 AI 질문, 추천 근거 원문 이동과 복귀, 질문 한도·지연·근거 부족 상태
- S06 로그인 직후 실제 GPS 위치 권한 자동 요청, 진행·성공·실패 화면 및 수동 재시도 (시연 모드는 기존 수동 흐름 유지)
- S07 MY, 등록 동네, 프로필, 닉네임·비밀번호, 로그아웃·탈퇴
- S08 현재 구의 탐색, 검색 및 검색 결과 없음

## 시연 순서

1. 성동구 홈에서 브리핑을 확인한다. AI 챗봇에서 조용한 카페를 선택한 후 보낸다.
2. 추천 근거 글을 열고 돌아오면 기존 질문과 답변이 남아 있다.
3. 탐색에서 서울숲 글을 찾는다.
4. 글쓰기 버튼으로 글을 등록한 뒤 내 글 더보기에서 수정 및 삭제한다.
5. GPS 전환은 앱에 지역 선택 메뉴를 두지 않고 별도 시연 좌표로 진행한다. 아래 주소 중 하나를 브라우저에서 연다.

| 시연 좌표 | 주소 |
| --- | --- |
| 성동구 | http://localhost:3000/?gps=37.5446,127.0559 |
| 강남구 | http://localhost:3000/?gps=37.4979,127.0276 |
| 서울 밖 | http://localhost:3000/?gps=35.1796,129.0756 |

시연 빌드에서만 주소 뒤에 `?state=feed-loading`, `empty`, `feed-error`, `brief-error`, `gps-denied`, `gps-timeout`, `outside`, `ai-limit`, `ai-error`, `ai-no-evidence`, `ai-removed`, `post-limit`, `upload-error`, `post-forbidden`, `no-trends`, `login`, `login-error`를 붙여 해당 상태를 점검할 수 있다. 예를 들어 `?state=ai-error`로 접속해 AI 챗봇에서 질문한다. 일반 앱의 메뉴 또는 지역 선택 기능은 아니다.

## 실제 API 연동

기존 API의 로그인·가입·재발급·내 정보·피드·상세·게시글 작성/수정/삭제·이미지 업로드·댓글 목록/작성/수정/삭제·좋아요·계정 변경/탈퇴·AI 추천 질문·AI 브리핑·내가 쓴 글·등록 동네 변경·인기순·검색·인기 장소를 연결한다. 서버에서 빈 피드도 정확한 구를 표시할 수 있도록 기존 백엔드의 Zone 판정기와 공개 경로를 이용한 GET `/api/v1/locations/current`를 추가했다. 응답 데이터는 `{inServiceArea, zoneId, zoneName}` 이다. 해당 변경을 포함한 백엔드를 실행해야 한다.

인기 주제 집계는 기존 백엔드에 구현된 API가 없어 시연 모드에서만 예시 기능을 제공하고, 운영에서는 표시하지 않는다. 운영 빌드에는 시연 사진 및 가상 답변이 포함되지 않는다. 회원가입에서 프로필 사진을 선택하면 계정 생성 직후 기존 로그인·이미지 업로드·프로필 변경 API를 호출해 등록하고 임시 세션을 종료한다. 사진 등록만 실패한 경우 계정은 생성 상태를 유지하며 팝업으로 MY에서 다시 등록할 수 있음을 안내한다.

AI 추천은 POST `/api/v1/ai/questions`로 질문하고 응답의 `posts`를 추천 근거로 표시한다. 남은 질문 횟수는 조회 API가 없어 첫 답변을 받은 후 표시한다. 횟수 초과(429), 답변 실패(503), 요청 시간 초과(16초)는 각각 안내한다.

질문과 답변은 한 대화로 쌓아 보여준다. 응답의 `conversationId`를 다음 질문에 함께 보내면 서버가 최근 대화를 참고해 답변한다. "새 대화"를 누르거나 구가 바뀌거나 로그아웃하면 대화를 비우며, 대화는 메모리에만 있어 새로고침하면 사라진다. 실패한 질문은 마지막 질문일 때만 다시 시도하거나 고칠 수 있다.

홈의 AI 브리핑은 GET `/api/v1/ai/briefing`의 `summary`와 생성 시각을 표시하며, 홈에 들어오거나 구가 바뀔 때 새로 불러온다. 실패해도 동네 글은 그대로 표시한다.

MY의 내가 쓴 글은 GET `/api/v1/posts/me`로 현재 위치한 구에서 쓴 글만 불러온다. 위치를 확인하지 않은 상태면 위치 확인을 먼저 안내한다.

프로필 사진은 PATCH `/api/v1/members/me/profile-image`로 변경한다. MY의 프로필 변경에서 사진을 삭제하면 `profileImageUrl`에 `null`을 보내 기본 이미지로 되돌리고, 피드를 다시 불러와 내 글의 작성자 사진에도 반영한다.

등록 동네는 PATCH·DELETE `/api/v1/members/me/zone`으로 현재 위치한 구 또는 서울 비거주로 변경한다. 30일 제한에 걸리면 응답의 `availableAt`으로 다음 변경 가능 일시를 안내한다.

홈의 인기순은 GET `/api/v1/posts?sort=POPULAR`(선택한 정렬은 다른 화면에 다녀와도 유지하며 구가 바뀌면 최신순으로 돌아간다), 탐색의 검색은 GET `/api/v1/posts?keyword=`로 현재 구 전체 글을 불러온다. 검색은 글 본문만 대상으로 하며 검색어는 최대 50자이다. 인기 장소는 GET `/api/v1/ai/popular-places`의 이름과 글 수를 표시하고, 선택하면 그 이름으로 검색한다. 검색 결과는 다른 화면에 다녀와도 유지하며, 글이나 프로필을 바꾼 뒤에는 새로 검색한다. 검색창에서 엔터를 누르면 같은 검색어로 다시 검색한다.

게시글 상세의 댓글은 GET·POST `/api/v1/posts/{postId}/comments`, PATCH·DELETE `/api/v1/comments/{commentId}`, 좋아요는 POST `/api/v1/posts/{postId}/likes`를 호출하고, 바뀐 좋아요와 댓글 수를 피드에도 반영한다. 좋아요는 홈 피드의 카드에서도 누를 수 있다. 원 댓글을 삭제하면 답글도 함께 삭제된다. 댓글 응답에 `residentType`이 없으면 주민/방문객 뱃지를 표시하지 않는다.

게시글 상세의 사진을 누르거나 두 손가락으로 벌리면 전체 화면으로 보여준다. 전체 화면에서는 두 손가락, 두 번 누르기, 마우스 휠로 최대 4배까지 확대하며, 뒤로 가기를 누르면 게시글로 돌아온다.

좌표, 인증 토큰은 메모리에만 저장한다. 위치 변경 시 이전 구의 요청을 취소하고 피드·AI 답변·검색어를 비운다. 실제 구 판정과 글 참여 권한은 서버에서 결정한다.

마스코트 자산 경로는 `src/assets/mascot.webp`이다. 원본 첨부 다운로드의 DNS 오류로 사용자의 노란 해태 이미지를 참고해 생성한 임시 자산을 사용했다. 원본 파일을 확보하면 같은 경로에 넣고 다시 빌드하면 된다.

## 검증

`npm run standalone`, `npm run build` 후 Playwright와 Chrome 환경에서 `node tests/demo.cjs`, `node tests/api.cjs`, `node tests/chat.cjs`, `node tests/briefing.cjs`, `node tests/my-posts.cjs`, `node tests/my-zone.cjs`, `node tests/explore.cjs`, `node tests/search-keep.cjs`, `node tests/feed-sort.cjs`, `node tests/feed-like.cjs`, `node tests/image-viewer.cjs`, `node tests/comments.cjs`, `node tests/signup-profile.cjs`, `node tests/profile-photo.cjs`를 실행한다. API 테스트는 모의 서버 응답으로 경로, 인증 및 GPS 헤더, 댓글·좋아요, AI 질문·브리핑, 내가 쓴 글, 등록 동네 변경, 인기순·검색·인기 장소 흐름을 검증하며 외부 API에 요청하지 않는다. 실제 서버 통합 테스트는 Gradle 다운로드가 가능한 환경에서 실행해야 한다.

Lucide 아이콘 라이선스는 public/lucide-LICENSE.txt에 있다.

추가 상태: ?state=append-loading은 피드의 다음 글 요청 중 상태를 확인합니다.
