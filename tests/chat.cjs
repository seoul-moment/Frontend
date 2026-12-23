const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:37.5,longitude:127.01}}),errors=[],asked=[]
p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
const zones={'37.5':{zoneId:3,zoneName:'성동구'},'37.4979':{zoneId:1,zoneName:'강남구'}}
// 피드에 없는 글을 근거로 사용한다.
const source={postId:77,authorNickname:'산책자',residentType:'RESIDENT',content:'창가 자리가 조용한 카페예요.',createdAt:'2026-12-20T11:15:00+09:00'}
const answer={title:'조용한 카페를 찾았어요',description:'창가 자리가 조용하다는 글이 있어요.',posts:[source],remainingCount:19,conversationId:'talk-1'}
let reply,held
const success=data=>({json:{result:'SUCCESS',data}}),fail=(status,code,message)=>({status,json:{result:'ERROR',data:null,error:{code,message}}})
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
const name=u.pathname.split('/api/v1/')[1],h=req.headers()
if(name==='auth/login')return r.fulfill(success({accessToken:'token1',refreshToken:'refresh1'}))
if(h.authorization!=='Bearer token1')errors.push('인증 헤더 '+name)
if(name==='members/me')return r.fulfill(success({memberId:2,email:'test@example.org',nickname:'테스트',zone:'성동구'}))
if(name==='auth/logout')return r.fulfill(success(null))
const zone=zones[h['x-latitude']];if(!zone||!h['x-longitude'])errors.push('위치 헤더 '+name)
if(name==='locations/current')return r.fulfill(success({inServiceArea:true,...zone}))
if(name==='ai/briefing')return r.fulfill(success({summary:'브리핑',generatedAt:'2026-12-20T11:15:00+09:00'}))
if(name==='posts')return r.fulfill(success({posts:[],hasNext:false,nextCursor:null}))
if(name==='posts/77/comments')return r.fulfill(success({comments:[]}))
if(name==='posts/77')return r.fulfill(success({...source,zoneName:'성동구',imageUrls:[],likeCount:0,commentCount:0,mine:false}))
if(name==='ai/questions'&&req.method()==='POST'){asked.push(req.postDataJSON());if(reply==='hold'){held=r;return}return r.fulfill(reply)}
errors.push(name);return r.abort()})
const input=p.getByRole('textbox',{name:'AI 질문'}),click=name=>p.getByRole('button',{name,exact:true}).click(),text=t=>p.getByText(t,{exact:true}).waitFor()
const login=async()=>{await p.locator('[type=email]').fill('test@example.org');await p.locator('[type=password]').fill('example-password');await click('로그인');await p.getByRole('link',{name:'설이',exact:true}).click();await p.locator('.chat-welcome').waitFor()}
const ask=async(q,result)=>{reply=result;await input.fill(q);await click('질문하기')}

await p.goto('http://localhost:3000/');await login()
assert.equal(await p.getByText('오늘 남은 질문').count(),0)

// 답변, 남은 횟수, 근거 글 이동과 복귀
await ask('  조용한 카페  ',success(answer));await text(answer.title);await text(answer.description);await text('추천 근거 1개');await text('· 오늘 남은 질문 19 / 20')
assert.deepEqual(asked,[{question:'조용한 카페'}]);assert.match(await p.locator('#cite77').innerText(),/산책자 · 12\. 20\./)
await p.locator('#cite77').click();await p.locator('.fulltext').waitFor();assert.equal(await p.locator('.fulltext').innerText(),source.content)
await click('뒤로 가기');await text(answer.title)

// 근거가 없는 답변
await ask('강남역 맛집',success({title:'질문하신 역은 현재 위치한 동네에 있지 않습니다.',description:'다시 질문해 주세요.',posts:[],remainingCount:19,conversationId:'talk-1'}));await text('질문하신 역은 현재 위치한 동네에 있지 않습니다.');await p.getByRole('link',{name:'성동구 최신 글 보기'}).waitFor();assert.equal(await p.locator('.chat-turn').last().locator('.citation').count(),0)

// 이전 질문과 답변이 남고, 받은 대화 ID를 다음 질문에 보낸다.
assert.deepEqual(asked.at(-1),{question:'강남역 맛집',conversationId:'talk-1'});assert.equal(await input.inputValue(),'')
assert.deepEqual(await p.locator('.user-bubble').allInnerTexts(),['조용한 카페','강남역 맛집']);await text(answer.title)
await ask('싫어 다른 곳',success({...answer,title:'다른 카페를 찾았어요',conversationId:'talk-2'}));await text('다른 카페를 찾았어요');assert.equal(await p.locator('.user-bubble').count(),3);await p.locator('.chat-turn').last().locator('.user-bubble').waitFor();assert(await p.locator('.user-bubble').last().evaluate(e=>{const b=e.getBoundingClientRect();return b.top>=58&&b.bottom<=innerHeight}))
assert.equal(await p.locator('#cite77').count(),1)

// 다른 탭에 다녀와도 대화가 남고 마지막 질문을 보여준다.
await p.getByRole('link',{name:'MY',exact:true}).click();await p.getByRole('link',{name:'설이',exact:true}).click();await text('다른 카페를 찾았어요');assert.equal(await p.locator('.user-bubble').count(),3);await p.waitForFunction(()=>{const b=[...document.querySelectorAll('.user-bubble')].at(-1).getBoundingClientRect();return b.top>=58&&b.bottom<=innerHeight})

// 답변 실패 후 다시 시도
await ask('산책 코스',fail(503,'AI_003','지금은 답변을 만들 수 없습니다.'));await text('지금은 답변을 만들 수 없어요')
reply=success({...answer,remainingCount:18});await click('다시 시도');await p.locator('.chat-turn').last().getByText(answer.title,{exact:true}).waitFor();await text('· 오늘 남은 질문 18 / 20');assert.deepEqual(asked.at(-1),{question:'산책 코스',conversationId:'talk-2'});assert.equal(await p.locator('.user-bubble').filter({hasText:'산책 코스'}).count(),1)

// 네트워크 단절
reply='hold';held=null;await input.fill('연결 확인');await click('질문하기');while(!held)await p.waitForTimeout(20);await held.abort();await text('서버 연결을 확인한 후 다시 시도해 주세요.')
// 실패한 질문을 고치면 대화에서 빠지고 입력란에 다시 채워진다.
await click('질문 고치기');assert.equal(await input.inputValue(),'연결 확인');assert.equal(await p.locator('.user-bubble').filter({hasText:'연결 확인'}).count(),0)
// 새 대화를 시작하면 이전 대화 ID를 보내지 않는다.
await click('새 대화');await p.locator('.chat-welcome').waitFor();await ask('새 질문',success(answer));await text(answer.title);assert.deepEqual(asked.at(-1),{question:'새 질문'});assert.equal(await p.locator('.user-bubble').count(),1)

// 요청 시간 초과: 16초 제한만 짧게 바꾼다.
await p.evaluate(()=>{const timeout=AbortSignal.timeout.bind(AbortSignal);window.restoreTimeout=()=>AbortSignal.timeout=timeout;AbortSignal.timeout=()=>timeout(200)})
await ask('느린 질문','hold');await text('답변이 늦어지고 있어요');await p.evaluate(()=>window.restoreTimeout())

// 구가 바뀌면 진행 중인 요청을 취소하고 답변을 비운다.
const canceled=p.waitForEvent('requestfailed',r=>r.url().endsWith('/ai/questions'))
await ask('성동구 질문','hold');await p.getByText('성동구 글을 확인하고 있어요.').waitFor()
await p.context().setGeolocation({latitude:37.4979,longitude:127.0276});await click('현재 위치 다시 확인');await canceled
await p.getByText('강남구에서 뭘 찾고 계세요?').waitFor();assert.equal(await input.inputValue(),'');assert.equal(await p.locator('.user-bubble').count(),0);assert(await input.isEnabled())
// 바뀐 구에서는 새 대화로 질문한다.
await ask('강남구 질문',success(answer));await text(answer.title);assert.deepEqual(asked.at(-1),{question:'강남구 질문'})

// 횟수 초과
await ask('마지막 질문',fail(429,'AI_002','오늘 질문할 수 있는 횟수를 모두 사용했습니다.'));await text('오늘 질문을 모두 사용했어요');await text('· 오늘 남은 질문 0 / 20');assert(await input.isDisabled())

// 서비스 지역을 벗어나면 위치 확인으로 이동한다.
await click('질문 고치기');assert.equal(await input.inputValue(),'마지막 질문');await ask('서울 밖',fail(403,'Z_003','서비스 지역이 아닙니다.'));await p.waitForURL('**/location*');await text('서울 자치구를 확인할 수 없어요. 위치를 다시 확인해 주세요.')

// 다시 로그인하면 이전 회원의 남은 횟수를 보여주지 않는다.
await click('현재 위치 확인');await p.getByRole('link',{name:'MY',exact:true}).click();await click('로그아웃');await p.getByRole('dialog').getByRole('button',{name:'로그아웃',exact:true}).click();await login();assert.equal(await p.getByText('오늘 남은 질문').count(),0)
assert.deepEqual(errors,[]);console.log('Mock API AI answer, conversation, citations, remaining count, 429, 503, timeout, offline, district change and logout passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
