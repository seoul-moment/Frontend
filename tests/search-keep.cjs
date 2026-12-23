const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:37.5,longitude:127.01}}),errors=[],searches=[]
p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
const zones={'37.5':{zoneId:3,zoneName:'성동구'},'37.4979':{zoneId:1,zoneName:'강남구'}},server={31:{liked:false,likeCount:3},30:{liked:false,likeCount:0}}
let fail=false
const item=(postId,content)=>({postId,content,...server[postId],createdAt:'2026-12-20T11:15:00+09:00',residentType:'RESIDENT',authorNickname:'테스트',imageCount:0,commentCount:0})
const success=data=>({json:{result:'SUCCESS',data}})
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
const name=u.pathname.split('/api/v1/')[1],q=u.searchParams
if(name==='auth/login')return r.fulfill(success({accessToken:'token1',refreshToken:'refresh1'}))
if(name==='auth/logout'||name==='members/me/nickname')return r.fulfill(success(null))
if(name==='members/check-nickname')return r.fulfill(success({available:true}))
if(name==='members/me')return r.fulfill(success({memberId:2,email:'test@example.org',nickname:'테스트',zone:'성동구'}))
if(name==='locations/current')return r.fulfill(success({inServiceArea:true,...zones[req.headers()['x-latitude']]}))
if(name==='ai/briefing')return r.fulfill(success({summary:'브리핑',generatedAt:'2026-12-20T11:15:00+09:00'}))
if(name==='ai/popular-places')return r.fulfill(success({places:[]}))
if(name==='posts/31/comments')return r.fulfill(success({comments:[]}))
if(name==='posts/31/likes'){server[31]={liked:true,likeCount:4};return r.fulfill(success(server[31]))}
if(name==='posts/31'){if(req.method()==='DELETE')return r.fulfill(success(null));return r.fulfill(success({...item(31,'덕수궁 산책'),zoneName:'성동구',imageUrls:[],mine:true}))}
if(name==='posts'){if(q.has('keyword')){searches.push([q.get('keyword'),q.get('cursor')]);if(fail)return r.fulfill({status:500,json:{result:'ERROR',data:null,error:{code:'G_001',message:'잠시 후 다시 시도해 주세요.'}}})
return r.fulfill(q.get('cursor')?success({posts:[item(30,'덕수궁 카페')],nextCursor:null,hasNext:false}):success({posts:[item(31,'덕수궁 산책')],nextCursor:31,hasNext:true}))}
return r.fulfill(success({posts:[item(9,'최신 글')],nextCursor:null,hasNext:false}))}
errors.push(name);return r.abort()})
const button=name=>p.getByRole('button',{name,exact:true}),link=name=>p.getByRole('link',{name,exact:true}).click(),text=t=>p.getByText(t,{exact:true}).waitFor(),contents=()=>p.locator('.post-content').allInnerTexts(),box=p.getByRole('searchbox')
const login=async()=>{await p.locator('[type=email]').fill('test@example.org');await p.locator('[type=password]').fill('example-password');await button('로그인').click();await text('최신 글')}
const until=async n=>{for(let i=0;i<100&&searches.length<n;i++)await p.waitForTimeout(20);assert.equal(searches.length,n)}
// 돌아온 직후 화면에 결과가 바로 보이고, 잠시 기다려도 다시 요청하지 않는다.
const kept=async(n,expected)=>{assert.equal(await box.inputValue(),'덕수궁');assert.deepEqual(await contents(),expected);assert.equal(await p.getByText('검색하고 있어요').count(),0);await p.waitForTimeout(400);assert.equal(searches.length,n)}
const all=['덕수궁 산책','덕수궁 카페']
await p.goto('http://localhost:3000/');await login()

// 이어 받은 글까지 다른 탭에 다녀와도 유지한다.
await link('탐색');await box.fill('덕수궁');await text('덕수궁 산책');await button('다음 글 불러오기').click();await text('덕수궁 카페');await until(2)
await link('홈');await text('최신 글');await link('탐색');await kept(2,all)

// 상세에서 누른 좋아요를 검색 결과에도 반영한다.
await p.locator('.postrow a').first().click();await button('좋아요').click();await p.locator('.counts .liked').waitFor();await button('뒤로 가기').click();await box.waitFor();await kept(2,all)
assert.equal((await p.locator('.postrow .counts .liked').innerText()).trim(),'4')

// 엔터를 누르면 같은 검색어로 새로 검색한다.
await box.press('Enter');await until(3);await text('덕수궁 산책');assert.deepEqual(await contents(),['덕수궁 산책'])

// 입력 직후 탭을 옮겨도 검색을 마치고, 돌아와서 다시 요청하지 않는다.
await box.fill('');await box.fill('덕수궁');await link('홈');await until(4);await link('탐색');await text('덕수궁 산책');await kept(4,['덕수궁 산책'])

// 닉네임을 바꾸거나 글을 삭제하면 새로 검색한다.
await link('MY');await link('닉네임 변경');await p.locator('.input-wrap input').fill('새이름');await button('저장하기').click();await text('새이름');await link('탐색');await until(5);await text('덕수궁 산책')
await p.locator('.postrow a').first().click();await button('내 글 더보기').click();await button('글 삭제').click();await p.getByRole('dialog',{name:'삭제 확인'}).locator('.danger').click();await text('최신 글');await link('탐색');await until(6);await text('덕수궁 산책')

// 실패한 검색은 돌아왔을 때 다시 시도한다.
fail=true;await box.press('Enter');await text('잠시 후 다시 시도해 주세요.');await until(7);fail=false;await link('홈');await text('최신 글');await link('탐색');await until(8);await text('덕수궁 산책')

// 구가 바뀌면 검색어와 결과를 지운다.
await link('홈');await text('최신 글');await p.context().setGeolocation({latitude:37.4979,longitude:127.0276});await button('현재 위치 다시 확인').click();await p.locator('.location-trigger').filter({hasText:'강남구'}).waitFor()
await link('탐색');await text('최신 동네 글');assert.equal(await box.inputValue(),'');assert.equal(searches.length,8)

// 로그아웃하면 다음 로그인에서 이전 검색이 보이지 않는다.
await box.fill('덕수궁');await text('덕수궁 산책');await until(9);await link('MY');await p.getByRole('button',{name:'로그아웃'}).click();await p.getByRole('dialog',{name:'로그아웃 확인'}).locator('.danger').click();await login()
await link('탐색');await text('최신 동네 글');assert.equal(await box.inputValue(),'');assert.equal(searches.length,9)
assert.deepEqual(errors,[]);console.log('Search results: kept across tabs and details, synced, refreshed after changes, and cleared on district change and logout passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
