const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:37.5,longitude:127.01}}),errors=[],queries=[]
p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
const zones={'37.5':{zoneId:3,zoneName:'성동구'},'37.4979':{zoneId:1,zoneName:'강남구'}}
const item=(postId,content)=>({postId,content,createdAt:'2026-12-20T11:15:00+09:00',residentType:'RESIDENT',authorNickname:'테스트',imageCount:0,likeCount:0,commentCount:0})
const success=data=>({json:{result:'SUCCESS',data}}),failed={status:500,json:{result:'ERROR',data:null,error:{code:'G_001',message:'잠시 후 다시 시도해 주세요.'}}}
const page=(posts,nextCursor=null)=>success({posts,nextCursor,hasNext:nextCursor!==null})
let reply=failed
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
const name=u.pathname.split('/api/v1/')[1],h=req.headers()
if(name==='auth/login')return r.fulfill(success({accessToken:'token1',refreshToken:'refresh1'}))
if(h.authorization!=='Bearer token1')errors.push('인증 헤더 '+name)
if(name==='members/me')return r.fulfill(success({memberId:2,email:'test@example.org',nickname:'테스트',zone:'성동구'}))
const zone=zones[h['x-latitude']];if(!zone||!h['x-longitude'])errors.push('위치 헤더 '+name)
if(name==='locations/current')return r.fulfill(success({inServiceArea:true,...zone}))
if(name==='posts')return r.fulfill(page([]))
if(name==='posts/me'){queries.push(u.search);return reply==='hold'?undefined:r.fulfill(reply)}
if(name==='posts/41/comments')return r.fulfill(success({comments:[]}))
if(name==='posts/41')return r.fulfill(success({...item(41,'첫 번째 글'),zoneName:'성동구',imageUrls:[],mine:true}))
errors.push(name);return r.abort()})
const click=name=>p.getByRole('button',{name,exact:true}).click(),text=t=>p.getByText(t,{exact:true}).waitFor()

// 위치 확인 전에는 요청하지 않고, 위치를 확인하면 내가 쓴 글로 돌아온다.
await p.addInitScript(()=>{
 const gps=navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);let first=true
 navigator.geolocation.getCurrentPosition=(success,error,options)=>{if(first){first=false;error({code:1})}else gps(success,error,options)}
})
await p.goto('http://localhost:3000/');await p.locator('[type=email]').fill('test@example.org');await p.locator('[type=password]').fill('example-password');await click('로그인')
await text('위치 권한이 필요해요');assert.equal(await p.getByRole('button',{name:'위치 다시 확인',exact:true}).isEnabled(),true)
await p.getByRole('link',{name:'MY로 이동'}).click();await p.getByRole('link',{name:'내가 쓴 글'}).click();await text('현재 위치를 확인해 주세요');assert.equal(queries.length,0)
await p.getByRole('link',{name:'위치 확인하기'}).click();await click('현재 위치 확인');await p.waitForURL('**/me/posts')

// 실패 후 다시 시도
await text('내가 쓴 글을 불러오지 못했어요');reply=page([item(42,'두 번째 글'),item(41,'첫 번째 글')],41);await click('다시 시도')
await text('첫 번째 글');await text('성동구에서 쓴 글만 표시해요.');assert.equal(await p.locator('.postrow time').first().innerText(),'12. 20. 11:15')

// 다음 글: 실패해도 앞의 글은 남는다.
reply=failed;await click('다음 글 보기');await text('잠시 후 다시 시도해 주세요.');assert.equal(await p.locator('.postrow').count(),2)
reply=page([item(40,'오래된 글')]);await click('다시 시도');await text('오래된 글');assert.equal(await p.locator('.postrow').count(),3);assert.equal(await p.getByRole('button',{name:'다음 글 보기'}).count(),0)
assert.deepEqual(queries,['?size=20','?size=20','?size=20&cursor=41','?size=20&cursor=41'])

// 게시글 상세로 이동했다가 돌아온다.
reply='hold';await p.locator('.postrow a').nth(1).click();await p.locator('.fulltext').waitFor();const requested=p.waitForRequest(r=>r.url().includes('/posts/me'));await click('뒤로 가기');await requested;await p.locator('.loading-line').waitFor()

// 구가 바뀌면 진행 중인 요청을 취소하고 새 구의 글을 불러온다.
const canceled=p.waitForEvent('requestfailed',r=>r.url().includes('/posts/me'));reply=page([])
await p.context().setGeolocation({latitude:37.4979,longitude:127.0276});await click('현재 위치 다시 확인');await canceled
await text('강남구에서 쓴 글만 표시해요.');await text('현재 구에 작성한 글이 없어요');assert.equal(await p.locator('.postrow').count(),0)
assert.deepEqual(errors,[]);console.log('Mock API my posts, location guide, retry, paging, detail and district change passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
