const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:37.5,longitude:127.01}}),errors=[],popular=[],searches=[]
p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
const zones={'37.5':{zoneId:3,zoneName:'성동구'},'37.4979':{zoneId:1,zoneName:'강남구'}}
const item=(postId,content,likeCount=0)=>({postId,content,likeCount,createdAt:'2026-12-20T11:15:00+09:00',residentType:'RESIDENT',authorNickname:'테스트',imageCount:0,commentCount:0})
const success=data=>({json:{result:'SUCCESS',data}}),failed=(status,message)=>({status,json:{result:'ERROR',data:null,error:{code:'G_001',message}}})
const page=(posts,nextCursor=null)=>success({posts,nextCursor,hasNext:nextCursor!==null})
let sorted=page([item(5,'좋아요 많은 글',9),item(8,'그다음 글',4)],8),places=failed(503,'실패'),found=()=>page([])
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
const name=u.pathname.split('/api/v1/')[1],h=req.headers(),q=u.searchParams
if(name==='auth/login')return r.fulfill(success({accessToken:'token1',refreshToken:'refresh1'}))
if(h.authorization!=='Bearer token1')errors.push('인증 헤더 '+name)
if(name==='members/me')return r.fulfill(success({memberId:2,email:'test@example.org',nickname:'테스트',zone:'성동구'}))
const zone=zones[h['x-latitude']];if(!zone||!h['x-longitude'])errors.push('위치 헤더 '+name)
if(name==='locations/current')return r.fulfill(success({inServiceArea:true,...zone}))
if(name==='ai/briefing')return r.fulfill(success({summary:'브리핑',generatedAt:'2026-12-20T11:15:00+09:00'}))
if(name==='ai/popular-places')return r.fulfill(places)
if(name==='posts/31/comments')return r.fulfill(success({comments:[]}))
if(name==='posts/31')return r.fulfill(success({...item(31,'서울숲 산책'),zoneName:'성동구',imageUrls:[],mine:false}))
if(name==='posts'){if(q.get('sort')==='POPULAR'){popular.push([zone.zoneName,q.get('cursor')]);return r.fulfill(sorted)}
if(q.has('keyword')){searches.push([q.get('keyword'),q.get('cursor')]);const result=found(q.get('keyword'));return result instanceof Promise?r.fulfill(await result).catch(()=>{}):r.fulfill(result)}
return r.fulfill(page([item(9,'최신 글')]))}
errors.push(name);return r.abort()})
const click=name=>p.getByRole('button',{name,exact:true}).click(),link=name=>p.getByRole('link',{name,exact:true}).click(),text=t=>p.getByText(t,{exact:true}).waitFor(),contents=()=>p.locator('.post-content').allInnerTexts(),box=p.getByRole('searchbox')
const until=async check=>{for(let i=0;i<100&&!check();i++)await p.waitForTimeout(20);assert(check())}

// 홈 인기순: 서버 순서대로 보여주고 다음 글을 이어 붙인다.
await p.goto('http://localhost:3000/');await p.locator('[type=email]').fill('test@example.org');await p.locator('[type=password]').fill('example-password');await click('로그인');await click('현재 위치 확인')
await text('최신 글');assert.equal(popular.length,0);await click('인기순');await text('좋아요 많은 글');assert.deepEqual(await contents(),['좋아요 많은 글','그다음 글'])
sorted=page([item(8,'그다음 글',4),item(2,'좋아요 적은 글')]);await click('다음 글 보기');await text('좋아요 적은 글');assert.deepEqual(await contents(),['좋아요 많은 글','그다음 글','좋아요 적은 글']);assert.deepEqual(popular,[['성동구',null],['성동구','8']])
await click('최신순');assert.deepEqual(await contents(),['최신 글'])

// 인기순을 보는 중에 구가 바뀌면 최신순으로 돌아가고, 인기순은 새 구에서 다시 불러온다.
await click('인기순');await until(()=>popular.length===3);sorted=failed(500,'잠시 후 다시 시도해 주세요.');await p.context().setGeolocation({latitude:37.4979,longitude:127.0276});await click('현재 위치 다시 확인')
await p.locator('.location-trigger').filter({hasText:'강남구'}).waitFor();await text('최신 글');assert.equal(await p.getByText('좋아요 많은 글').count(),0)
await click('인기순');await text('동네 글을 불러오지 못했어요');assert.equal(popular.at(-1)[0],'강남구');sorted=page([item(70,'강남 인기 글',3)]);await click('다시 시도');await text('강남 인기 글')

// 인기 장소가 실패해도 최신 글을 볼 수 있고, 다시 시도할 수 있다.
await link('탐색');await text('인기 장소를 불러오지 못했어요.');await text('최신 글')
places=success({places:[{name:'서울숲',postCount:7},{name:'뚝섬역',postCount:3}]});await click('다시 시도');await text('서울숲');await text('7개 글')

// 인기 장소를 누르면 그 이름으로 검색한다.
found=()=>page([item(31,'서울숲 산책')],31);await p.locator('.trend').first().click();await text('서울숲 산책');assert.equal(await box.inputValue(),'서울숲');await text('검색 결과 1개 이상')
found=()=>failed(500,'잠시 후 다시 시도해 주세요.');await click('다음 글 불러오기');await text('잠시 후 다시 시도해 주세요.');found=()=>page([item(30,'서울숲 카페')]);await click('다시 시도');await text('서울숲 카페');await text('검색 결과 2개')
assert.deepEqual(searches,[['서울숲',null],['서울숲','31'],['서울숲','31']])

// 글을 보고 돌아와도 검색어가 남아 있다.
found=()=>page([item(31,'서울숲 산책')]);await p.locator('.postrow a').first().click();await p.locator('.fulltext').waitFor();await click('뒤로 가기');await text('서울숲 산책');assert.equal(await box.inputValue(),'서울숲')

// 입력을 멈춘 뒤 한 번만 요청하고, 공백만 바뀌면 다시 요청하지 않는다.
searches.length=0;found=k=>page([item(50,k+' 결과')]);await box.fill('');await box.pressSequentially('카페&책 ',{delay:20});await text('카페&책 결과');await p.waitForTimeout(400);assert.deepEqual(searches,[['카페&책',null]])

// 늦게 도착한 이전 검색 결과는 무시한다.
let release;found=k=>k==='느린'?new Promise(done=>release=()=>done(page([item(60,'느린 결과')]))):page([item(61,'빠른 결과')])
await box.fill('느린');await until(()=>release);await box.fill('빠른');await text('빠른 결과');release();await p.waitForTimeout(200);assert.deepEqual(await contents(),['빠른 결과'])

// 결과 없음, 검색어 지우기, 50자 제한
found=()=>page([]);await box.fill('없는 장소');await text('검색 결과가 없어요');await click('검색어 지우기');await text('최신 동네 글');await text('최신 글');assert.equal(await box.getAttribute('maxlength'),'50')

// 구가 바뀌면 검색어를 지우고 새 구의 인기 장소를 보여준다.
await box.fill('없는 장소');await text('검색 결과가 없어요');places=success({places:[{name:'성수역',postCount:2}]});await p.context().setGeolocation({latitude:37.5,longitude:127.01});await click('현재 위치 다시 확인');await text('성수역');assert.equal(await box.inputValue(),'');assert.equal(await p.getByText('뚝섬역',{exact:true}).count(),0)
assert.deepEqual(errors,[]);console.log('Mock API popular sort, search, debounce, stale result, popular places and district change passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
