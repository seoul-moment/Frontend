const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:37.5,longitude:127.01}}),errors=[],likes=[]
p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
const server={9:{liked:false,likeCount:3},5:{liked:false,likeCount:8}}
let hold=null,fail=false
const item=(postId,content)=>({postId,content,...server[postId],createdAt:'2026-12-20T11:15:00+09:00',residentType:'RESIDENT',authorNickname:'테스트',imageCount:0,commentCount:2})
const success=data=>({json:{result:'SUCCESS',data}})
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
const name=u.pathname.split('/api/v1/')[1],h=req.headers(),like=name.match(/^posts\/(\d+)\/likes$/)
if(name==='auth/login')return r.fulfill(success({accessToken:'token1',refreshToken:'refresh1'}))
if(name==='members/me')return r.fulfill(success({memberId:2,email:'test@example.org',nickname:'테스트',zone:'성동구'}))
if(name==='locations/current')return r.fulfill(success({inServiceArea:true,zoneId:3,zoneName:'성동구'}))
if(name==='ai/briefing')return r.fulfill(success({summary:'브리핑',generatedAt:'2026-12-20T11:15:00+09:00'}))
if(like){assert.equal(req.method(),'POST');if(h.authorization!=='Bearer token1'||!h['x-latitude']||!h['x-longitude'])errors.push('헤더 '+name);likes.push(Number(like[1]));if(hold)await hold
if(fail)return r.fulfill({status:500,json:{result:'ERROR',data:null,error:{code:'G_001',message:'잠시 후 다시 시도해 주세요.'}}})
const s=server[like[1]];s.liked=!s.liked;s.likeCount+=s.liked?1:-1;return r.fulfill(success({...s}))}
if(name==='posts/9/comments')return r.fulfill(success({comments:[]}))
if(name==='posts/9')return r.fulfill(success({...item(9,'첫 글'),zoneName:'성동구',imageUrls:[],mine:false}))
if(name==='posts')return r.fulfill(success({posts:u.searchParams.get('sort')==='POPULAR'?[item(5,'둘째 글'),item(9,'첫 글')]:[item(9,'첫 글'),item(5,'둘째 글')],nextCursor:null,hasNext:false}))
errors.push(name);return r.abort()})
const button=name=>p.getByRole('button',{name,exact:true}),text=t=>p.getByText(t,{exact:true}).waitFor(),row=t=>p.locator('.postrow').filter({hasText:t}),heart=t=>row(t).getByRole('button',{name:'좋아요',exact:true})
const shows=async(t,pressed,count)=>{await row(t).locator(`button[aria-pressed=${pressed}]:enabled`).waitFor();assert.equal((await heart(t).innerText()).trim(),String(count))}
await p.goto('http://localhost:3000/');await p.locator('[type=email]').fill('test@example.org');await p.locator('[type=password]').fill('example-password');await button('로그인').click();await text('첫 글');const home=p.url()

// 요청 중에는 다시 눌러도 한 번만 보내고, 상세로 이동하지 않는다.
await shows('첫 글',false,3);const size=await heart('첫 글').boundingBox();assert(size.width>=44&&size.height>=44)
let release;hold=new Promise(done=>release=done);await heart('첫 글').click();await heart('첫 글').click({force:true});release();hold=null
await shows('첫 글',true,4);assert.deepEqual(likes,[9]);assert.equal(p.url(),home);await shows('둘째 글',false,8)
if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE})

// 인기순에서 누른 좋아요를 최신순에도 반영하고, 다시 누르면 취소한다.
await button('인기순').click();await p.locator('.postrow').first().filter({hasText:'둘째 글'}).waitFor();await shows('첫 글',true,4);await heart('둘째 글').click();await shows('둘째 글',true,9)
await button('최신순').click();await p.locator('.postrow').first().filter({hasText:'첫 글'}).waitFor();await shows('둘째 글',true,9);await heart('둘째 글').click();await shows('둘째 글',false,8)

// 실패하면 이유를 알리고 값을 그대로 둔다.
fail=true;await heart('첫 글').click();await text('잠시 후 다시 시도해 주세요.');await shows('첫 글',true,4);fail=false

// 본문과 댓글 수는 상세로 이동하고, 상세에서 취소한 좋아요가 피드에 보인다.
await row('첫 글').getByRole('link',{name:'댓글 2개 보기'}).click();await p.locator('.fulltext').waitFor();assert.equal(await button('좋아요').getAttribute('aria-pressed'),'true');await button('좋아요').click();await p.locator('.detail-post button[aria-pressed=false]:enabled').waitFor();await button('뒤로 가기').click();await shows('첫 글',false,3)
await row('첫 글').locator('.post-content').click();await p.locator('.fulltext').waitFor()
assert.deepEqual(errors,[]);console.log('Feed like: toggle, single request, sort and detail sync, failure, and post links passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
