const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');

// Run npm run standalone before this test.
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
 const context=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),p=await context.newPage(),errors=[]
 p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(path.resolve('moment-seoul.html')).href);await p.locator('.postrow').first().waitFor()
 const cdp=await context.newCDPSession(p),viewer=p.getByRole('dialog',{name:'사진 크게 보기'}),button=name=>viewer.getByRole('button',{name,exact:true})
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 const gesture=async(from,to)=>{await touch('touchStart',from);for(let i=1;i<=8;i++){await touch('touchMove',from.map(([x,y],n)=>[x+(to[n][0]-x)*i/8,y+(to[n][1]-y)*i/8]));await p.waitForTimeout(16)}await touch('touchEnd',[])}
 const scale=()=>viewer.locator('img').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a),shiftX=()=>viewer.locator('img').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).e)
 const until=async(check,label)=>{for(let i=0;i<100&&!(await check());i++)await p.waitForTimeout(20);assert(await check(),label)}
 const closed=async()=>{await viewer.waitFor({state:'detached'});assert(await p.locator('.fulltext').isVisible());assert.equal(await p.evaluate(()=>document.body.style.overflow),'')}
 const center=async locator=>{const r=await locator.boundingBox();return [r.x+r.width/2,r.y+r.height/2]}

 // 피드의 사진은 전체 화면 대신 게시글로 이동한다.
 await p.locator('.postrow .postpic').first().tap();await p.locator('.fulltext').waitFor();assert.equal(await viewer.count(),0)

 // 사진 한 장: 한 번 누르면 화면 전체에 열리고 닫기, Esc, 뒤로 가기로 게시글에 돌아온다.
 const single=p.locator('.gallery-image'),post=p.url(),scroll=()=>p.evaluate(()=>scrollY)
 await single.scrollIntoViewIfNeeded();const before=await scroll()
 for(const close of [()=>button('닫기').tap(),()=>p.keyboard.press('Escape'),()=>p.goBack()]){
  await single.tap();await viewer.waitFor();const box=await viewer.boundingBox();assert.deepEqual([box.width,box.height],[390,844]);assert.equal(await scale(),1);await close();await closed();assert.equal(p.url(),post);assert.equal(await scroll(),before)
 }

 // 두 손가락으로 벌리면 손을 떼지 않아도 열리면서 확대된다.
 const [cx,cy]=await center(single)
 await gesture([[cx-30,cy],[cx+30,cy]],[[cx-75,cy],[cx+75,cy]]);await viewer.waitFor();await until(async()=>Math.abs(await scale()-2.5)<.2,'pinch from the post');assert.equal(await p.evaluate(()=>visualViewport.scale),1)
 // 전체 화면에서 더 벌리면 4배까지 확대되고, 오므리면 원래 크기로 돌아온다.
 await gesture([[170,420],[220,420]],[[20,420],[370,420]]);await until(async()=>await scale()===4,'maximum zoom')
 await gesture([[195,420],[195,420]].map(([x,y],i)=>[x+(i?20:-20),y]),[[195-60,420],[195+60,420]]);assert.equal(await scale(),4)
 const x=await shiftX();await gesture([[200,420]],[[260,420]]);assert.notEqual(await shiftX(),x,'drag moves the zoomed photo')
 await gesture([[20,420],[370,420]],[[185,420],[205,420]]);await until(async()=>await scale()===1,'pinch back')
 // 두 번 누르면 확대하고, 다시 두 번 누르면 되돌린다.
 for(const expected of [2.5,1]){await p.touchscreen.tap(195,420);await p.touchscreen.tap(195,420);await until(async()=>await scale()===expected,'double tap '+expected);await p.waitForTimeout(350)}
 await button('닫기').tap();await closed()
 // 전체 화면을 닫은 뒤의 뒤로 가기는 피드로 이동한다.
 await p.getByRole('button',{name:'뒤로 가기'}).tap();await p.locator('.postrow').first().waitFor()

 // 여러 장: 보던 사진부터 열고, 닫으면 마지막으로 본 사진에 맞춘다.
 await p.getByRole('link',{name:'글쓰기'}).click();await p.locator('.editor-body').fill('확대 테스트');await p.locator('input[type=file]').setInputFiles(['public/icon.png','public/icon512.png','src/demo/0.webp']);await p.waitForFunction(()=>document.querySelectorAll('.upload-image img').length===3);await p.locator('.editor-footer .primary').click();await p.getByText('확대 테스트',{exact:true}).click()
 const track=p.locator('.gallery-track'),count=p.locator('.gallery-count'),shown=viewer.locator('.viewer-count');await track.waitFor();await track.scrollIntoViewIfNeeded()
 await p.getByRole('button',{name:'다음 사진'}).tap();await until(async()=>await count.innerText()==='2 / 3','gallery second photo')
 await track.tap();await viewer.waitFor();assert.equal(await shown.innerText(),'2 / 3')
 await gesture([[300,420]],[[90,420]]);await until(async()=>await shown.innerText()==='3 / 3','swipe next');assert.equal(await button('다음 사진').count(),0)
 await gesture([[300,420]],[[90,420]]);assert.equal(await shown.innerText(),'3 / 3')
 await button('이전 사진').tap();await until(async()=>await shown.innerText()==='2 / 3','previous button');await p.keyboard.press('ArrowLeft');assert.equal(await shown.innerText(),'1 / 3');await p.keyboard.press('ArrowRight');assert.equal(await shown.innerText(),'2 / 3')
 // 마지막 사진에서 다음 버튼이 사라져도 방향키를 쓸 수 있다.
 await button('다음 사진').tap();await until(async()=>await shown.innerText()==='3 / 3','next button');await p.keyboard.press('ArrowLeft');assert.equal(await shown.innerText(),'2 / 3');await p.keyboard.press('ArrowRight');assert.equal(await shown.innerText(),'3 / 3')
 await button('닫기').tap();await closed();await until(async()=>await count.innerText()==='3 / 3','gallery follows the viewer')

 // 마우스: 끌면 사진만 넘어가고, 누르면 열린다. 휠로 확대한다.
 await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:false});const [mx,my]=await center(track)
 await p.mouse.move(mx-100,my);await p.mouse.down();await p.mouse.move(mx+100,my,{steps:6});await p.mouse.up();await until(async()=>await count.innerText()==='2 / 3','mouse drag');assert.equal(await viewer.count(),0)
 await p.mouse.click(mx,my);await viewer.waitFor();await p.mouse.move(195,420);await p.mouse.wheel(0,-400);await until(async()=>await scale()>1.5,'wheel zoom');await p.keyboard.press('Escape');await closed()
 await track.focus();await p.keyboard.press('Enter');await viewer.waitFor();await p.keyboard.press('Escape');await closed()
 assert.deepEqual(errors,[]);console.log('Image viewer: tap, pinch, double tap, wheel, pan, swipe, close, back button, and gallery sync passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
