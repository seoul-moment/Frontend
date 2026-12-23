const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:37.5,longitude:127.01}}),errors=[],calls=[];
p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
const item={postId:23,createdAt:'2026-12-21T11:15:00+09:00',residentType:'RESIDENT',content:'연동 테스트',authorNickname:'테스트',imageCount:0,likeCount:0,commentCount:0}
await p.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
const name=u.pathname.split('/api/v1/')[1],h=req.headers(),ok=data=>r.fulfill({json:{result:'SUCCESS',data}});calls.push(name);
if(name==='auth/login')return ok({accessToken:'token1',refreshToken:'refresh1'});if(name==='auth/reissue')return ok({accessToken:'token2',refreshToken:'refresh2'});if(h.authorization==='Bearer token1')return r.fulfill({status:401,json:{result:'ERROR'}});if(h.authorization!=='Bearer token2')errors.push('인증 헤더');
if(name==='members/me')return ok({memberId:2,email:'test@example.org',nickname:'테스트',zone:'성동구'});if(name==='auth/logout')return ok(null);
if(h['x-latitude']!=='37.5'||h['x-longitude']!=='127.01')errors.push('위치 헤더')
if(name==='locations/current')return ok({inServiceArea:true,zoneId:3,zoneName:'성동구'})
if(name==='ai/briefing')return ok({summary:'브리핑',generatedAt:'2026-12-21T11:15:00+09:00'})
if(name==='posts')return ok({posts:[item],hasNext:false,nextCursor:null})
if(name==='posts/23')return ok({...item,zoneName:'성동구',imageUrls:[],mine:false})
if(name==='posts/23/comments'&&req.method()==='POST')return ok({commentId:3});
if(name==='posts/23/comments')return ok({comments:[]});
errors.push(name);return r.abort()})
await p.goto('http://localhost:3000/');await p.locator('[type=email]').fill('test@example.org');await p.locator('[type=password]').fill('example-password');
await p.getByRole('button',{name:'로그인',exact:true}).click();await p.getByRole('button',{name:'현재 위치 확인',exact:true}).click();await p.locator('.postrow').first().waitFor();await p.getByRole('button',{name:'현재 위치 다시 확인'}).click();await p.locator('.location-trigger').filter({hasText:'성동구'}).waitFor();assert.equal(new URL(p.url()).pathname,'/');await p.locator('.postrow a').click();await p.locator('.fulltext').waitFor();assert.equal(await p.locator('.fulltext').innerText(),item.content)
await p.getByRole('textbox',{name:'댓글',exact:true}).fill('댓글 API 연동');await p.getByRole('button',{name:'댓글 등록'}).click();await p.getByText('댓글을 등록했어요.').waitFor()
await p.getByRole('button',{name:'뒤로 가기'}).click();await p.getByRole('link',{name:'MY',exact:true}).click();await p.getByRole('button',{name:'로그아웃',exact:true}).click();await p.getByRole('dialog').getByRole('button',{name:'로그아웃',exact:true}).click();await p.locator('[type=email]').waitFor()
assert.deepEqual(errors,[]);assert.equal(calls.filter(c=>c==='auth/reissue').length,1);assert(calls.includes('locations/current'));assert(calls.includes('posts/23/comments'));console.log('Mock API login, token rotation, current GPS, feed, detail, comment create, logout passed',calls)
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
