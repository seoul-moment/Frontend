const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:37.5,longitude:127.01}}),errors=[]
p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
const zones={'37.5':{zoneId:3,zoneName:'성동구'},'37.4979':{zoneId:1,zoneName:'강남구'}}
const item=(postId,content)=>({postId,content,likeCount:0,createdAt:'2026-12-20T11:15:00+09:00',residentType:'RESIDENT',authorNickname:'테스트',imageCount:0,commentCount:0})
const success=data=>({json:{result:'SUCCESS',data}})
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
const name=u.pathname.split('/api/v1/')[1]
if(name==='auth/login')return r.fulfill(success({accessToken:'token1',refreshToken:'refresh1'}))
if(name==='members/me')return r.fulfill(success({memberId:2,email:'test@example.org',nickname:'테스트',zone:'성동구'}))
if(name==='locations/current')return r.fulfill(success({inServiceArea:true,...zones[req.headers()['x-latitude']]}))
if(name==='ai/briefing')return r.fulfill(success({summary:'브리핑',generatedAt:'2026-12-20T11:15:00+09:00'}))
if(name==='ai/popular-places')return r.fulfill(success({places:[]}))
if(name==='posts/5/comments')return r.fulfill(success({comments:[]}))
if(name==='posts/5')return r.fulfill(success({...item(5,'인기 글'),zoneName:'성동구',imageUrls:[],mine:false}))
if(name==='posts')return r.fulfill(success({posts:[u.searchParams.get('sort')==='POPULAR'?item(5,'인기 글'):item(9,'최신 글')],nextCursor:null,hasNext:false}))
errors.push(name);return r.abort()})
const button=name=>p.getByRole('button',{name,exact:true}),link=name=>p.getByRole('link',{name,exact:true}).click(),text=t=>p.getByText(t,{exact:true}).waitFor()
const selected=async name=>{assert.equal(await button(name).getAttribute('aria-pressed'),'true');assert.equal(await p.locator('.sort-toggle [aria-pressed=true]').count(),1)}
await p.goto('http://localhost:3000/');await p.locator('[type=email]').fill('test@example.org');await p.locator('[type=password]').fill('example-password');await button('로그인').click();await text('최신 글');await selected('최신순')

// 제목은 왼쪽, 정렬 버튼은 오른쪽 한 줄에 놓이고 넘치지 않는다.
for(const width of [320,390,480]){await p.setViewportSize({width,height:844});const title=await p.getByRole('heading',{name:'동네 이야기'}).boundingBox(),toggle=await p.getByRole('group',{name:'글 정렬'}).boundingBox();assert(title.x+title.width<=toggle.x);assert(toggle.x+toggle.width<=width);assert(toggle.width<width/2);assert(toggle.height<50);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)}
await p.setViewportSize({width:390,height:844})

// 게시글이나 다른 탭에 다녀와도 인기순을 유지한다.
await button('인기순').click();await text('인기 글');await selected('인기순');if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE})
await p.locator('.postrow a').first().click();await p.locator('.fulltext').waitFor();await button('뒤로 가기').click();await p.locator('.postrow').first().waitFor();await selected('인기순');await text('인기 글')
await link('탐색');await text('최신 동네 글');await link('홈');await selected('인기순');await text('인기 글')

// 구가 바뀌면 최신순으로 돌아간다.
await p.context().setGeolocation({latitude:37.4979,longitude:127.0276});await button('현재 위치 다시 확인').click();await p.locator('.location-trigger').filter({hasText:'강남구'}).waitFor();await text('최신 글');await selected('최신순')
assert.deepEqual(errors,[]);console.log('Feed sort: layout, selected state, kept across pages, and reset on district change passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
