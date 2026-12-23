const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:37.5,longitude:127.01}}),errors=[]
p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
const zones={'37.5':{zoneId:3,zoneName:'성동구'},'37.4979':{zoneId:1,zoneName:'강남구'}}
const item={postId:23,createdAt:'2026-12-21T11:15:00+09:00',residentType:'RESIDENT',content:'동네 글',authorNickname:'테스트',imageCount:0,likeCount:0,commentCount:0}
const success=data=>({json:{result:'SUCCESS',data}}),failed={status:503,json:{result:'ERROR',data:null,error:{code:'AI_003',message:'지금은 답변을 만들 수 없습니다.'}}}
const brief=summary=>success({summary,generatedAt:'2026-12-21T11:20:00+09:00'})
let reply='hold',feed='ok',held=null,count=0
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
const name=u.pathname.split('/api/v1/')[1],h=req.headers()
if(name==='auth/login')return r.fulfill(success({accessToken:'token1',refreshToken:'refresh1'}))
if(h.authorization!=='Bearer token1')errors.push('인증 헤더 '+name)
if(name==='members/me')return r.fulfill(success({memberId:2,email:'test@example.org',nickname:'테스트',zone:'성동구'}))
const zone=zones[h['x-latitude']];if(!zone||!h['x-longitude'])errors.push('위치 헤더 '+name)
if(name==='locations/current')return r.fulfill(success({inServiceArea:true,...zone}))
if(name==='posts'){if(feed==='hold')return;return r.fulfill(success({posts:[item],hasNext:false,nextCursor:null}))}
if(name==='ai/popular-places')return r.fulfill(success({places:[]}))
if(name==='ai/briefing'){count++;if(reply==='hold'){held=r;return}return r.fulfill(reply)}
errors.push(name);return r.abort()})
const click=name=>p.getByRole('button',{name,exact:true}).click(),link=name=>p.getByRole('link',{name,exact:true}).click(),text=t=>p.getByText(t,{exact:true}).waitFor()

// 브리핑을 기다리는 동안에도 동네 글을 볼 수 있다.
await p.goto('http://localhost:3000/');await p.locator('[type=email]').fill('test@example.org');await p.locator('[type=password]').fill('example-password');await click('로그인');await click('현재 위치 확인')
await p.locator('.postrow').waitFor();await text('동네 글을 읽고 있어요.')
await held.fulfill(brief('성수동 카페가 여유로워요.'));await text('성수동 카페가 여유로워요.');await text('11:20 기준');assert.equal(count,1)

// 홈에 다시 들어오면 새로 불러오고, 실패하면 이전 브리핑을 유지한다.
reply=failed;await link('탐색');const refreshed=p.waitForResponse(r=>r.url().endsWith('/ai/briefing'));await link('홈');await refreshed;await p.locator('.brief[aria-busy=false]').waitFor();await text('성수동 카페가 여유로워요.');assert.equal(count,2)

// 구가 바뀌면 진행 중인 요청을 취소하고 새 구의 브리핑을 불러온다.
reply='hold';await link('탐색');const requested=p.waitForRequest(r=>r.url().endsWith('/ai/briefing'));await link('홈');await requested
const canceled=p.waitForEvent('requestfailed',r=>r.url().endsWith('/ai/briefing'));reply=failed
await p.context().setGeolocation({latitude:37.4979,longitude:127.0276});await click('현재 위치 다시 확인');await canceled
await text('브리핑을 불러오지 못했어요.');assert.equal(await p.getByText('성수동 카페가 여유로워요.').count(),0);await p.locator('.postrow').waitFor()

// 실패 후 다시 시도
reply=brief('강남역 주변은 차가 밀려요.');await click('다시 시도');await text('강남역 주변은 차가 밀려요.')

// 피드 요청 시간 초과: 16초 제한만 짧게 바꾼다.
await p.evaluate(()=>{const timeout=AbortSignal.timeout.bind(AbortSignal);AbortSignal.timeout=()=>timeout(500)})
feed='hold';await click('현재 위치 다시 확인');await text('서버 연결을 확인한 후 다시 시도해 주세요.')
assert.deepEqual(errors,[]);console.log('Mock API briefing, loading, retry, refresh, district change and feed timeout passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
