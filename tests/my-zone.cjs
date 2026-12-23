const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:37.5,longitude:127.01}}),errors=[],changes=[]
p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
const zones={'37.5':{inServiceArea:true,zoneId:3,zoneName:'성동구'},'37.4979':{inServiceArea:true,zoneId:1,zoneName:'강남구'},'35.1796':{inServiceArea:false,zoneId:null,zoneName:null}}
const success=(data=null)=>({json:{result:'SUCCESS',data}})
let reply=success()
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
const name=u.pathname.split('/api/v1/')[1],h=req.headers()
if(name==='auth/login')return r.fulfill(success({accessToken:'token1',refreshToken:'refresh1'}))
if(h.authorization!=='Bearer token1')errors.push('인증 헤더 '+name)
if(name==='members/me')return r.fulfill(success({memberId:2,email:'test@example.org',nickname:'테스트',zone:'성동구'}))
if(name==='members/me/zone'){changes.push([req.method(),h['x-latitude'],h['x-longitude']]);return r.fulfill(reply)}
if(name==='locations/current')return r.fulfill(success(zones[h['x-latitude']]))
if(name==='posts')return r.fulfill(success({posts:[],nextCursor:null,hasNext:false}))
if(name==='ai/briefing')return r.fulfill(success({summary:'브리핑',generatedAt:'2026-12-20T11:15:00+09:00'}))
errors.push(name);return r.abort()})
const click=name=>p.getByRole('button',{name,exact:true}).click(),text=t=>p.getByText(t,{exact:true}).waitFor(),registered=name=>p.locator('.page h2').filter({hasText:name}).waitFor()
const move=(latitude,longitude)=>p.context().setGeolocation({latitude,longitude}),dialog=p.getByRole('dialog')
const confirm=()=>dialog.getByRole('button',{name:'변경하기'}).click()

await p.addInitScript(()=>{
 const gps=navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);let first=true
 navigator.geolocation.getCurrentPosition=(success,error,options)=>{if(first){first=false;error({code:1})}else gps(success,error,options)}
})
await p.goto('http://localhost:3000/');await p.locator('[type=email]').fill('test@example.org');await p.locator('[type=password]').fill('example-password');await click('로그인');await text('위치 권한이 필요해요')
await p.getByRole('link',{name:'MY로 이동'}).click();await p.getByRole('link',{name:/우리 동네/}).click();await registered('성동구')

// 바꿀 수 없는 위치에서는 변경 요청을 보내지 않는다.
await click('GPS로 현재 위치 확인');await text('이미 성동구로 등록되어 있어요.')
await move(35.1796,129.0756);await click('GPS로 현재 위치 확인');await text('서울 내에서 위치를 확인해 주세요.');assert.equal(await dialog.count(),0)

// 취소하면 바뀌지 않고, 확인하면 확인한 위치로 변경한다.
await move(37.4979,127.0276);await click('GPS로 현재 위치 확인');await text('강남구로 변경할까요?');await dialog.getByRole('button',{name:'취소'}).click();await registered('성동구');assert.deepEqual(changes,[])
await click('GPS로 현재 위치 확인');await text('강남구로 변경할까요?');await confirm();await registered('강남구');await text('등록 동네를 변경했어요.');assert.deepEqual(changes,[['PATCH','37.4979','127.0276']])

// 30일 제한: 다음 변경 가능 일시를 안내한다.
reply={status:429,json:{result:'ERROR',data:null,error:{code:'M_014',message:'30일 제한',data:{availableAt:'2027-01-22T10:30:00+09:00'}}}}
await click('서울 비거주로 변경');await text('서울 비거주로 변경할까요?');await confirm();await text('등록 동네는 1. 22. 10:30부터 다시 바꿀 수 있어요.');assert.equal(await dialog.count(),0);await registered('강남구')

// 다른 화면으로 이동하면 이전 오류를 보여주지 않는다.
await p.getByRole('button',{name:'뒤로 가기'}).click();await click('로그아웃');await dialog.waitFor();assert.equal(await dialog.locator('.error').count(),0);await dialog.getByRole('button',{name:'취소'}).click()

// 서울 비거주로 변경하면 MY와 홈에 반영한다.
reply=success();await p.getByRole('link',{name:/우리 동네/}).click();await click('서울 비거주로 변경');await confirm();await registered('서울 비거주');assert.deepEqual(changes.at(-1),['DELETE',undefined,undefined]);assert.equal(await p.getByRole('button',{name:'서울 비거주로 변경'}).count(),0)
await p.locator('.brand').click();await click('현재 위치 확인');await p.locator('.zone-line .role').filter({hasText:'방문객'}).waitFor()
assert.deepEqual(errors,[]);console.log('Mock API registered district change, clear, confirm, cooldown and home role passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
