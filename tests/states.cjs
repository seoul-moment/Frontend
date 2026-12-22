const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:320,height:740}}),errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));const url=pathToFileURL(path.resolve('moment-seoul.html')).href,button=name=>p.getByRole('button',{name,exact:true}),link=name=>p.getByRole('link',{name,exact:true});
await p.goto(url+'?state=login-error');await button('시연 계정으로 시작').click();await p.getByText('이메일 또는 비밀번호를 확인해 주세요.',{exact:true}).waitFor();await link('회원가입').click();
await button('다음').click();await p.getByText('이메일 형식을 확인해 주세요.',{exact:true}).waitFor();
await p.getByLabel('이메일',{exact:false}).first().fill('seoul@example.com');await button('중복 확인').first().click();await p.getByText('이미 사용 중인 이메일이에요.',{exact:true}).waitFor();
await p.locator('input[type=email]').fill('new@example.com');await p.locator('input[type=password]').nth(0).fill('example-password1!');await p.locator('input[type=password]').nth(1).fill('example-password1!');await button('다음').click();await p.getByText('프로필을 입력하세요',{exact:true}).waitFor();await button('가입하기').click();await p.getByText('공백 없이 2~10자로 입력해 주세요.',{exact:true}).waitFor();await p.getByLabel('닉네임',{exact:true}).fill('중복닉네임');await button('중복 확인').click();await p.getByText('이미 사용 중인 닉네임이에요.',{exact:true}).waitFor();await p.getByLabel('닉네임',{exact:true}).fill('새로운이웃');
await p.locator('input[type=file]').setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('text')});
await p.getByRole('alertdialog').getByText('JPG, PNG, WebP 사진을 선택해 주세요.',{exact:true}).waitFor();assert.equal(await p.locator('.photo-circle img').count(),0);await p.getByRole('alertdialog').getByRole('button',{name:'확인'}).click();
await p.locator('input[type=file]').setInputFiles('public/icon.png');await p.locator('.photo-circle img').waitFor();assert(await p.locator('.photo-circle img').evaluate(img=>img.complete&&img.naturalWidth>0));
await button('사진 삭제').click();assert.equal(await p.locator('.photo-circle img').count(),0);await p.locator('input[type=file]').setInputFiles('public/icon.png');await p.locator('.photo-circle img').waitFor();
await p.locator('input[type=date]').fill('1999-05-08');await p.locator('select').selectOption('FEMALE');await button('현재 위치 확인').click();await p.getByRole('button',{name:'성동구 · 위치 확인 완료'}).waitFor();await button('가입하기').click();await p.getByText('가입이 완료됐어요',{exact:true}).waitFor();await link('로그인하기').click();await p.locator('input[type=email]').fill('new@example.com');await p.locator('input[type=password]').fill('example-password1!');await button('로그인').click();await button('현재 위치 확인').click();await p.locator('.postrow').first().waitFor();await link('MY').click();await p.getByText('새로운이웃',{exact:true}).waitFor();await p.locator('.profileline img').waitFor();assert(await p.locator('.profileline img').evaluate(img=>img.complete&&img.naturalWidth>0));
await p.goto(url+'?state=append-loading');await button('다음 글 보기').click();await p.getByText('다음 글 불러오고 있어요',{exact:true}).waitFor();await p.getByText('다음 글 불러오고 있어요',{exact:true}).waitFor({state:'detached'});assert((await p.locator('.postrow').count())>=8)
await p.goto(url+'?state=post-limit');await link('글쓰기').click();await p.getByText('다음 작성 시간을 확인하세요',{exact:true}).waitFor()
await p.goto(url+'?state=upload-error');await link('글쓰기').click();
await p.locator('.editor-body').fill('사진 오류 테스트');
const picker=p.locator('input[type=file]'),dialog=p.getByRole('alertdialog',{name:'사진 업로드 실패'});
async function expectUploadError(reason,thumbs=0){
 await dialog.waitFor();await dialog.getByText(reason,{exact:true}).waitFor();
 const box=await dialog.boundingBox(),view=p.viewportSize();assert(Math.abs(box.x+box.width/2-view.width/2)<2);assert(Math.abs(box.y+box.height/2-view.height/2)<2);
 assert.equal(await p.locator('.upload-image img').count(),thumbs);
 assert.equal(await p.locator('.upload').count(),thumbs);
 await dialog.getByRole('button',{name:'확인',exact:true}).click();await dialog.waitFor({state:'detached'});
 assert.equal(await p.locator('.editor-body').inputValue(),'사진 오류 테스트');
}
await picker.setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('not an image')});
await expectUploadError('JPG, PNG, WebP 사진을 선택해 주세요.');
await picker.setInputFiles({name:'too-big.png',mimeType:'image/png',buffer:Buffer.alloc(10*1024*1024+1)});
await expectUploadError('사진은 한 장에 10MB까지 올릴 수 있어요.');
await picker.setInputFiles('public/icon.png');
await p.locator('.upload-pending').waitFor();assert.equal(await p.locator('.upload-image img').count(),0);
await expectUploadError('사진을 올리지 못했어요.');
await picker.setInputFiles('public/icon.png');await p.getByText('대표',{exact:true}).waitFor();assert.equal(await p.locator('.upload-image img').count(),1);
await picker.setInputFiles({name:'invalid.gif',mimeType:'image/gif',buffer:Buffer.from('GIF89a')});
await expectUploadError('JPG, PNG, WebP 사진을 선택해 주세요.',1);
assert.equal(await p.locator('.upload-image img').first().evaluate(img=>img.complete&&img.naturalWidth>0),true);
await p.goto(url+'?state=upload-error');await link('MY').click();await link('프로필 변경').click();
await p.locator('input[type=file]').setInputFiles('public/icon.png');await dialog.getByText('사진을 올리지 못했어요.',{exact:true}).waitFor();await dialog.getByRole('button',{name:'확인',exact:true}).click();
await p.goto(url+'?state=no-trends');await link('탐색').click();await p.locator('.place-grid img').first().waitFor();assert.equal(await p.locator('.trend').count(),0)
assert.deepEqual(errors,[]);console.log('Signup validation and duplicate checks, GPS registration, append loading, post cooldown, upload error dialogs, successful reattachment, no-trends passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
