const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
 const imageUrl='https://images.example.test/profile.png';
 for(const fail of [false,true]){
  const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844}}),calls=[],errors=[];let storedPhoto=null;
  p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{navigator.geolocation.getCurrentPosition=(_success,error)=>error({code:1})});
  await p.route('**/*',r=>{const req=r.request(),u=new URL(req.url());
   if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
   if(u.href===imageUrl)return r.fulfill({path:'public/icon.png',contentType:'image/png'});
   const name=u.pathname.split('/api/v1/')[1],h=req.headers(),ok=data=>r.fulfill({json:{result:'SUCCESS',data}});calls.push(name);
   if(name==='members/check-email'||name==='members/check-nickname')return ok({available:true});
   if(name==='members'){assert.equal(req.method(),'POST');assert.equal(req.postDataJSON().nickname,'새로운이웃');return ok({memberId:9})}
   if(name==='auth/login')return ok({accessToken:'signup-token',refreshToken:'refresh-token'});
   assert.equal(h.authorization,'Bearer signup-token');
   if(name==='images'){
    assert(req.method()==='POST'&&h['content-type'].startsWith('multipart/form-data'));
    return fail?r.fulfill({status:502,json:{result:'ERROR',error:{message:'사진을 올리지 못했어요.'}}}):ok({imageUrl});
   }
   if(name==='members/me/profile-image'){assert.equal(req.method(),'PATCH');storedPhoto=req.postDataJSON().profileImageUrl;return ok({profileImageUrl:storedPhoto})}
   if(name==='auth/logout')return ok(null);
   if(name==='members/me')return ok({memberId:9,email:'new@example.org',nickname:'새로운이웃',zone:null,profileImageUrl:storedPhoto});
   errors.push(name);return r.abort();
  });
  const button=name=>p.getByRole('button',{name,exact:true}),link=name=>p.getByRole('link',{name,exact:true});
  await p.goto('http://localhost:3000/signup');await p.locator('input[type=email]').fill('new@example.org');assert.equal(await p.locator('#signup-nickname').count(),0);await p.locator('input[type=password]').nth(0).fill('example-password');await p.locator('input[type=password]').nth(1).fill('example-password');await button('다음').click();
  await p.getByText('프로필을 입력하세요',{exact:true}).waitFor();assert.equal(calls.filter(c=>c==='members/check-nickname').length,0);await p.getByLabel('닉네임',{exact:true}).fill('새로운이웃');const photo=await p.locator('.profile-photo-block').boundingBox(),nick=await p.locator('.nickname-field').boundingBox();assert(nick.y>=photo.y+photo.height-1);assert.equal(await p.locator('.avatar-grid').count(),0);
  if(process.env.CAPTURE&&!fail)await p.screenshot({path:'../tmp/signup-profile-empty.png',fullPage:true});
  await p.locator('input[type=file]').setInputFiles('public/icon.png');await p.locator('.photo-circle img').waitFor();
  assert.equal(calls.filter(c=>c==='images').length,0,'Unauthenticated image upload must not occur');
  await p.locator('input[type=date]').fill('1999-05-08');await p.locator('select').selectOption('FEMALE');await p.getByText('서울 비거주',{exact:true}).click();
  if(process.env.CAPTURE&&!fail)await p.screenshot({path:'../tmp/signup-profile-selected.png',fullPage:true});
  for(const width of [320,390,430]){await p.setViewportSize({width,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)}
  await button('가입하기').click();await p.getByText('가입이 완료됐어요',{exact:true}).waitFor();
  if(fail){const dialog=p.getByRole('alertdialog');await dialog.getByText('사진을 올리지 못했어요.',{exact:true}).waitFor();assert.equal(await p.locator('.photo-circle img').count(),0);await dialog.getByRole('button',{name:'확인'}).click();assert.equal(storedPhoto,null)}else assert.equal(storedPhoto,imageUrl);
  assert.deepEqual(calls.slice(-4),fail?['members','auth/login','images','auth/logout']:['auth/login','images','members/me/profile-image','auth/logout']);
  await link('로그인하기').click();await p.locator('input[type=email]').fill('new@example.org');await p.locator('input[type=password]').fill('example-password');await button('로그인').click();await p.getByText('위치 권한이 필요해요',{exact:true}).waitFor();await link('MY로 이동').click();await p.getByText('새로운이웃',{exact:true}).waitFor();
  assert.equal(await p.locator('.profileline img').count(),fail?0:1);if(!fail)await p.locator('.profileline img').evaluate(img=>img.decode());
  assert.deepEqual(errors,[]);assert.equal(calls.filter(c=>c==='members').length,1);await p.close();
 }
 console.log('Signup profile layout, staged photo, authenticated upload+profile update, failure popup, and login persistence passed');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
