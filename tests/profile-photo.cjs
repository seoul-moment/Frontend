const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
 const imageUrl='https://images.example.test/profile.png',defaultUrl='/images/default-profile.png';
 // 세로로 긴 사진도 원 안에 맞아야 한다.
 const tallPhoto='<svg xmlns="http://www.w3.org/2000/svg" width="470" height="950"><rect width="470" height="950" fill="green"/></svg>';
 const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:37.5,longitude:127.01}}),errors=[],patches=[];
 let stored=imageUrl,fail=false,feeds=0;
 p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{const req=r.request(),u=new URL(req.url());
  if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
  if(u.href===imageUrl)return r.fulfill({contentType:'image/svg+xml',body:tallPhoto});
  const name=u.pathname.split('/api/v1/')[1],ok=data=>r.fulfill({json:{result:'SUCCESS',data}});
  if(name==='auth/login')return ok({accessToken:'token1',refreshToken:'refresh1'});
  if(req.headers().authorization!=='Bearer token1')errors.push('인증 헤더 '+name);
  if(name==='members/me')return ok({memberId:2,email:'test@example.org',nickname:'테스트',zone:'성동구',profileImageUrl:stored});
  if(name==='locations/current')return ok({inServiceArea:true,zoneId:3,zoneName:'성동구'});
  if(name==='ai/briefing')return ok({summary:'브리핑',generatedAt:'2026-12-20T11:15:00+09:00'});
  if(name==='posts'){feeds++;return ok({posts:[{postId:9,content:'내 글',likeCount:0,commentCount:0,imageCount:0,createdAt:'2026-12-20T11:15:00+09:00',residentType:'RESIDENT',authorNickname:'테스트',authorProfileImageUrl:stored}],nextCursor:null,hasNext:false})}
  if(name==='members/me/profile-image'){
   assert.equal(req.method(),'PATCH');patches.push(req.postDataJSON());
   if(fail)return r.fulfill({status:500,json:{result:'ERROR',data:null,error:{code:'G_001',message:'잠시 후 다시 시도해 주세요.'}}});
   stored=req.postDataJSON().profileImageUrl??defaultUrl;return ok({profileImageUrl:stored});
  }
  errors.push(name);return r.abort();
 });
 const button=name=>p.getByRole('button',{name,exact:true}),link=name=>p.getByRole('link',{name,exact:true}),dialog=p.getByRole('dialog',{name:'프로필 사진 삭제 확인'});
 const fits=async selector=>{const img=p.locator(selector+' img').first();await img.evaluate(el=>el.decode());const [photo,circle]=[await img.boundingBox(),await p.locator(selector).filter({has:p.locator('img')}).first().boundingBox()];assert(photo.y>=circle.y-.5&&photo.y+photo.height<=circle.y+circle.height+.5,selector+' photo '+photo.height+' in '+circle.height)};
 await p.goto('http://localhost:3000/');await p.locator('[type=email]').fill('test@example.org');await p.locator('[type=password]').fill('example-password');await button('로그인').click();
 // 로그인 후 위치 확인은 자동으로 진행될 수 있다.
 await p.locator('.postrow .person img').waitFor();const before=feeds;await fits('.postrow .person');await fits('.mast-profile');
 await link('MY').click();await fits('.profileline .person');await link('프로필 변경').click();await p.locator('.photo-circle img').waitFor();await fits('.photo-circle');
 // trial은 버튼이 다른 요소에 가려져 있으면 실패한다.
 await p.locator('.photo-action').click({trial:true});await button('사진 삭제').click({trial:true});
 assert((await button('사진 삭제').boundingBox()).height>=44);

 // 취소하면 요청을 보내지 않고 사진이 그대로 남는다.
 await button('사진 삭제').click();await dialog.getByRole('button',{name:'취소'}).click();await dialog.waitFor({state:'detached'});
 assert.equal(patches.length,0);assert.equal(await p.locator('.photo-circle img').count(),1);

 // 실패하면 확인 창에 이유를 보여주고 사진을 유지한다.
 fail=true;await button('사진 삭제').click();await dialog.getByRole('button',{name:'삭제하기'}).click();await dialog.getByText('잠시 후 다시 시도해 주세요.',{exact:true}).waitFor();
 assert.equal(await p.locator('.photo-circle img').count(),1);

 // 성공하면 null을 보내고 기본 이미지로 돌아가며 삭제 버튼이 사라진다.
 fail=false;await dialog.getByRole('button',{name:'삭제하기'}).click();await dialog.waitFor({state:'detached'});await p.getByText('기본 이미지로 변경했어요.',{exact:true}).waitFor();
 assert.deepEqual(patches,[{profileImageUrl:null},{profileImageUrl:null}]);
 assert.equal(await p.locator('.photo-circle img').count(),0);assert.equal(await button('사진 삭제').count(),0);assert.equal(await p.locator('.mast-profile img').count(),0);

 // 홈으로 돌아가면 피드를 다시 불러와 내 글에도 기본 이미지를 보여준다.
 await link('홈').click();await p.getByText('내 글',{exact:true}).waitFor();
 assert.equal(feeds,before+1);assert.equal(await p.locator('.postrow .person img').count(),0);
 assert.deepEqual(errors,[]);console.log('Profile photo delete: cancel, failure, reset to default, and feed refresh passed');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
