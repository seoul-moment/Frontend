const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},permissions:['geolocation'],geolocation:{latitude:37.5,longitude:127.01}}),errors=[],sent=[]
p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
const success=(data=null)=>({json:{result:'SUCCESS',data}}),failed={status:500,json:{result:'ERROR',data:null,error:{code:'G_001',message:'잠시 후 다시 시도해 주세요.'}}}
const post={postId:23,createdAt:'2026-12-21T11:15:00+09:00',residentType:'RESIDENT',content:'동네 글',authorNickname:'글쓴이',imageCount:0,likeCount:4,liked:false,commentCount:2}
const comment=(commentId,content,more={})=>({commentId,content,authorNickname:'이웃',authorProfileImageUrl:'/images/default-profile.png',residentType:'RESIDENT',mine:false,edited:false,createdAt:'2026-12-20T09:05:00+09:00',replies:[],...more})
const first=()=>comment(1,'원 댓글',{mine:true,replies:[comment(2,'이어진 이야기',{parentCommentId:1,residentType:'VISITOR',authorNickname:'방문이웃',authorProfileImageUrl:'https://images.example.org/me.png'})]})
let list=failed,like=success({liked:true,likeCount:5}),remove=success(),update=success()
let releasePost,releaseComments
const postGate=new Promise(resolve=>{releasePost=resolve}),commentsGate=new Promise(resolve=>{releaseComments=resolve})
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.hostname==='localhost'){const file='dist'+u.pathname;return r.fulfill({path:fs.existsSync(file)&&fs.statSync(file).isFile()?file:'dist/index.html'})}
if(u.hostname==='images.example.org')return r.fulfill({path:'public/icon.png'})
const name=u.pathname.split('/api/v1/')[1],h=req.headers(),method=req.method()
if(name==='auth/login')return r.fulfill(success({accessToken:'token1',refreshToken:'refresh1'}))
if(h.authorization!=='Bearer token1')errors.push('인증 헤더 '+name)
if(name==='members/me')return r.fulfill(success({memberId:2,email:'test@example.org',nickname:'테스트',zone:'성동구'}))
if(h['x-latitude']!=='37.5'||h['x-longitude']!=='127.01')errors.push('위치 헤더 '+name)
if(name==='locations/current')return r.fulfill(success({inServiceArea:true,zoneId:3,zoneName:'성동구'}))
if(name==='ai/briefing')return r.fulfill(success({summary:'브리핑',generatedAt:'2026-12-20T11:15:00+09:00'}))
if(name==='posts')return r.fulfill(success({posts:[post],hasNext:false,nextCursor:null}))
if(name==='posts/23'){await postGate;return r.fulfill(success({...post,zoneName:'성동구',imageUrls:[],mine:false,edited:true}))}
if(name==='posts/23/comments'&&method==='GET'){await commentsGate;return r.fulfill(list)}
if(name==='posts/23/comments'&&method==='POST'){sent.push(req.postDataJSON());return r.fulfill(success({commentId:9}))}
if(name==='posts/23/likes'&&method==='POST'){sent.push('like');return r.fulfill(like)}
if(name.startsWith('comments/')&&method==='PATCH'){sent.push([name,req.postDataJSON()]);return r.fulfill(update)}
if(name.startsWith('comments/')&&method==='DELETE'){sent.push(name);return r.fulfill(remove)}
errors.push(name);return r.abort()})
const click=name=>p.getByRole('button',{name,exact:true}).click(),text=t=>p.getByText(t,{exact:true}).waitFor(),rows=p.locator('.comment'),row=t=>rows.filter({hasText:t}),dialog=p.getByRole('dialog'),heart=p.getByRole('button',{name:'좋아요',exact:true})
const write=async t=>{await p.getByRole('textbox',{name:'댓글',exact:true}).fill(t);await click('댓글 등록')}

// 댓글을 불러오지 못해도 글은 보이고, 다시 불러올 수 있다.
await p.goto('http://localhost:3000/');await p.locator('[type=email]').fill('test@example.org');await p.locator('[type=password]').fill('example-password');await click('로그인');await p.locator('.post-link').click()
const postSkeleton=p.getByRole('status',{name:'게시글을 불러오고 있어요'}),commentsSkeleton=p.getByRole('status',{name:'댓글을 불러오고 있어요'})
await postSkeleton.waitFor();await commentsSkeleton.waitFor()
assert.equal(await postSkeleton.evaluate(el=>getComputedStyle(el).animationDuration),'2s');assert.equal(await commentsSkeleton.evaluate(el=>getComputedStyle(el).animationDuration),'2s')
assert.equal(await p.locator('.fulltext').count(),0);assert.equal(await rows.count(),0)
releasePost();await p.locator('.fulltext').waitFor();await postSkeleton.waitFor({state:'detached'});await commentsSkeleton.waitFor()
assert.equal(await rows.count(),0);releaseComments();await commentsSkeleton.waitFor({state:'detached'})
await text('잠시 후 다시 시도해 주세요.');assert.equal(await p.locator('.fulltext').innerText(),'동네 글');assert.equal(await p.getByText('첫 댓글을 남겨 보세요.').count(),0)
list=success({comments:[first(),comment(3,'배지 없는 댓글',{residentType:undefined})]});await click('댓글 다시 불러오기');await text('댓글 3');await p.locator('.detail-post').getByText('수정됨').waitFor()

// 작성순, 뱃지, 날짜, 프로필 사진, 본인 댓글만 더보기 버튼
assert.deepEqual((await rows.locator('p').allInnerTexts()).map(t=>t.replace(/\s*답글$/,'')),['원 댓글','이어진 이야기','배지 없는 댓글'])
assert.deepEqual(await rows.locator('.role').allInnerTexts(),['주민','방문객']);assert.equal(await row('원 댓글').locator('time').innerText(),'12. 20. 09:05');assert.equal(await row('이어진 이야기').locator('img').count(),1);assert.equal(await row('원 댓글').locator('img').count(),0)
assert.equal(await row('이어진 이야기').getAttribute('class'),'comment nested');assert.equal(await p.getByRole('button',{name:'내 댓글 더보기'}).count(),1)

// 댓글과 답글을 등록하면 목록을 다시 불러온다.
list=success({comments:[first(),comment(9,'새 댓글',{mine:true})]});await write('새 댓글');await text('댓글을 등록했어요.');await row('새 댓글').waitFor()
await row('새 댓글').getByRole('button',{name:'답글'}).click();await text('@이웃에게 답글');list=success({comments:[first(),comment(9,'새 댓글',{mine:true,replies:[comment(10,'새 답글',{parentCommentId:9,mine:true})]})]});await write('새 답글');await row('새 답글').waitFor()
assert.deepEqual(sent,[{content:'새 댓글',parentCommentId:null},{content:'새 답글',parentCommentId:9}])

// 답글에도 답글을 작성할 수 있으며, 서버가 원 댓글 아래에 저장하고 대상 멘션을 보존한다.
const nestedReply=comment(11,'@이웃 대댓글에도 답글\n두 번째 줄',{parentCommentId:9,mine:true})
await row('새 답글').getByRole('button',{name:'답글',exact:true}).click();await text('@이웃에게 답글')
assert.equal(await p.getByRole('textbox',{name:'댓글',exact:true}).getAttribute('maxlength'),'496')
await click('답글 취소');assert.equal(await p.getByRole('textbox',{name:'댓글',exact:true}).getAttribute('maxlength'),'500')
await row('새 답글').getByRole('button',{name:'답글',exact:true}).click();await text('@이웃에게 답글')
list=success({comments:[first(),comment(9,'새 댓글',{mine:true,replies:[comment(10,'새 답글',{parentCommentId:9,mine:true}),nestedReply]})]})
const replyEditor=p.getByRole('textbox',{name:'댓글',exact:true});await replyEditor.fill('대댓글에도 답글');const initialHeight=(await replyEditor.boundingBox()).height
await replyEditor.press('Shift+Enter');await p.keyboard.insertText('두 번째 줄');assert.equal(await replyEditor.inputValue(),'대댓글에도 답글\n두 번째 줄');assert.equal(sent.length,2);assert((await replyEditor.boundingBox()).height>initialHeight)
await replyEditor.press('Enter');await row('@이웃 대댓글에도 답글').waitFor();assert.equal(await row('@이웃 대댓글에도 답글').getAttribute('class'),'comment nested');await text('댓글 5')
assert.deepEqual(sent.at(-1),{content:'@이웃 대댓글에도 답글\n두 번째 줄',parentCommentId:10});assert.match(await row('@이웃 대댓글에도 답글').locator('p').innerText(),/대댓글에도 답글\n두 번째 줄/)

// 수정: 쓰던 글을 보관했다가 돌려주고, 바뀐 내용이 없으면 요청하지 않는다.
sent.length=0;const editor=p.getByRole('textbox',{name:'댓글',exact:true}),openEdit=async t=>{await row(t).getByRole('button',{name:'내 댓글 더보기'}).click();await click('댓글 수정');await text('댓글 수정 중')}
await editor.fill('쓰던 댓글');await openEdit('새 댓글');await openEdit('새 답글');assert.equal(await editor.inputValue(),'새 답글');await click('수정 취소');assert.equal(await editor.inputValue(),'쓰던 댓글')
await openEdit('새 답글');await click('댓글 수정 완료');await p.getByText('댓글 수정 중').waitFor({state:'detached'});assert.deepEqual(sent,[])
update=failed;await openEdit('새 답글');await editor.fill('고친 답글');await click('댓글 수정 완료');await p.locator('.comments .error').filter({hasText:'잠시 후 다시 시도해 주세요.'}).waitFor();assert.equal(await editor.inputValue(),'고친 답글');assert.equal(await row('새 답글').count(),1)
update=success();list=success({comments:[first(),comment(9,'새 댓글',{mine:true,replies:[comment(10,'고친 답글',{parentCommentId:9,mine:true,edited:true}),nestedReply]})]});await click('댓글 수정 완료');await text('댓글을 수정했어요.');await row('고친 답글').getByText('수정됨').waitFor();assert.equal(await p.locator('.comments').getByText('수정됨').count(),1)
assert.deepEqual(sent.at(-1),['comments/10',{content:'고친 답글'}]);assert.equal(await editor.inputValue(),'쓰던 댓글');await editor.fill('')

// 삭제: 답글이 있으면 함께 삭제된다고 안내하고, 실패하면 댓글이 남는다.
sent.length=0;await row('고친 답글').getByRole('button',{name:'내 댓글 더보기'}).click();await click('댓글 삭제');await dialog.getByText('삭제하면 되돌릴 수 없어요.').waitFor();await dialog.getByRole('button',{name:'취소'}).click()
await row('새 댓글').getByRole('button',{name:'내 댓글 더보기'}).click();await click('댓글 삭제');await dialog.getByText('달린 답글도 모두 삭제돼요.').waitFor();remove=failed;await dialog.getByRole('button',{name:'삭제'}).click();await dialog.getByText('잠시 후 다시 시도해 주세요.').waitFor();assert.equal(await row('새 댓글').count(),1)
remove=success();list=success({comments:[first()]});await dialog.getByRole('button',{name:'삭제'}).click();await row('새 댓글').waitFor({state:'detached'});await text('댓글 2');assert.equal(await dialog.count(),0);assert.deepEqual(sent,['comments/9','comments/9'])

// 좋아요: 서버가 돌려준 값을 표시하고, 실패하면 그대로 둔다.
await heart.click();await heart.filter({hasText:'5'}).waitFor();assert.equal(await heart.getAttribute('aria-pressed'),'true')
like=failed;await heart.click();await p.locator('.toast').filter({hasText:'잠시 후 다시 시도해 주세요.'}).waitFor();assert.equal(await heart.getAttribute('aria-pressed'),'true');assert.equal((await heart.innerText()).trim(),'5')

// 피드로 돌아가면 바뀐 좋아요와 댓글 수가 보인다.
list=success({comments:[]});await click('뒤로 가기');assert.equal((await p.locator('.postrow .counts').innerText()).replace(/\s+/g,' ').trim(),'5 2');await p.locator('.post-link').click();await text('첫 댓글을 남겨 보세요.')
assert.deepEqual(errors,[]);console.log('Mock API comments, replies, badges, edit, delete, likes and feed counts passed')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
