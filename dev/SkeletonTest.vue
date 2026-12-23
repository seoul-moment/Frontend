<script setup>
import {ref,onBeforeUnmount} from 'vue'
import {useApp} from '../src/store'
import Post from '../src/Post.vue'
import cafe from '../src/demo/0.webp'

const a=useApp()
const options=[['manual','수동 완료'],['0','즉시'],['2','2초'],['5','5초'],['10','10초'],['20','20초']]
const postDelay=ref('manual'),commentsDelay=ref('manual'),withImage=ref(false)
const runId=ref(0),postState=ref('loading'),commentsState=ref('waiting')
const phaseLabel={loading:'로딩 중',waiting:'게시글 응답 대기',done:'완료'}
let activeRun

// This test page is an independent app with its own Pinia instance. No API or GPS calls.
a.user={memberId:91,nickname:'서울산책',zone:'성동구',profileImageUrl:null}
a.zone={zoneId:1,zoneName:'성동구'}
a.coords={latitude:37.5446,longitude:127.0559}

function samplePost(run){
 return {postId:100,authorNickname:'산책자',createdAt:'2026-12-23T15:12:00+09:00',residentType:'RESIDENT',content:'서울숲 북문 앞 카페에 창가 자리가 비어 있어요. 햇살도 잘 들어오고 조용해서 잠깐 쉬어가기 좋아요.',imageUrls:run.withImage?[cafe]:[],imageCount:run.withImage?1:0,likeCount:12,commentCount:3,liked:false,mine:false,testRunId:run.id}
}
const sampleComments=()=>[
 {id:1,nickname:'소소한끼',residentType:'VISITOR',at:'15:14',content:'창가 쪽에도 콘센트가 있나요?',mine:false},
 {id:2,parent:1,nickname:'산책자',residentType:'RESIDENT',at:'15:16',content:'안쪽 두 자리에 있어요!',mine:false},
 {id:3,nickname:'나무그늘',residentType:'RESIDENT',at:'15:20',content:'좋은 정보 감사합니다. 오늘 한번 가봐야겠네요.',mine:false}
]

function waitForRelease(run,key,seconds){
 const phase=key==='post'?postState:commentsState
 return new Promise((resolve,reject)=>{
  let timer,settled=false
  function settle(cancelled){
   if(settled)return
   settled=true;clearTimeout(timer)
   if(cancelled||activeRun!==run){reject(new DOMException('테스트를 다시 시작했어요.','AbortError'));return}
   phase.value='done';resolve()
  }
  run[key]={finish:()=>settle(false),cancel:()=>settle(true)}
  phase.value='loading'
  if(seconds!=='manual')timer=setTimeout(run[key].finish,Number(seconds)*1000)
 })
}

a.post=async()=>{
 const run=activeRun
 await waitForRelease(run,'post',run.postDelay)
 return samplePost(run)
}
a.fetchComments=async post=>{
 const run=activeRun
 if(post.testRunId!==run.id)throw new DOMException('이전 테스트 요청','AbortError')
 await waitForRelease(run,'comments',run.commentsDelay)
 return sampleComments()
}

function start(){
 activeRun?.post?.cancel();activeRun?.comments?.cancel()
 activeRun={id:runId.value+1,postDelay:postDelay.value,commentsDelay:commentsDelay.value,withImage:withImage.value}
 a.posts=[samplePost(activeRun)]
 postState.value='loading';commentsState.value='waiting'
 runId.value=activeRun.id
}
function preset(post,comments){postDelay.value=post;commentsDelay.value=comments;start()}
function release(key){activeRun?.[key]?.finish()}
onBeforeUnmount(()=>{activeRun?.post?.cancel();activeRun?.comments?.cancel()})
start()
</script>

<template>
 <div class="test-site">
  <header class="test-header">
   <div><div class="test-brand">Moment Seoul <span>DEV</span></div><h1>스켈레톤 테스트</h1></div>
   <p>게시글과 댓글의 응답 시간을 조절해 실제 상세 화면을 확인하세요.</p>
  </header>
  <div class="test-layout">
   <aside class="test-controls">
    <section class="control-card">
     <h2>빠른 테스트</h2>
     <div class="presets">
      <button @click="preset('manual','manual')"><I n="LoaderCircle" s="18"/> 전체 로딩</button>
      <button @click="preset('0','manual')"><I n="MessageCircle" s="18"/> 댓글만 로딩</button>
      <button @click="preset('0','0')"><I n="CircleCheck" s="18"/> 로딩 완료</button>
     </div>
    </section>
    <section class="control-card">
     <h2>응답 시간 설정</h2>
     <label for="post-delay">게시글<select id="post-delay" v-model="postDelay"><option v-for="[value,label] in options" :key="value" :value="value">{{label}}</option></select></label>
     <label for="comments-delay">댓글<select id="comments-delay" v-model="commentsDelay"><option v-for="[value,label] in options" :key="value" :value="value">{{label}}</option></select></label>
     <label class="image-toggle"><input v-model="withImage" type="checkbox"/> 첨부 이미지 포함</label>
     <button class="start-button" @click="start"><I n="RotateCcw" s="19"/> 테스트 다시 시작</button>
    </section>
    <section class="control-card live-card" aria-live="polite">
     <h2>응답 상태</h2>
     <div class="phase-row"><div><strong>게시글</strong><span class="phase" :class="postState"><i/>{{phaseLabel[postState]}}</span></div><button :disabled="postState!=='loading'" @click="release('post')">완료</button></div>
     <div class="phase-row"><div><strong>댓글</strong><span class="phase" :class="commentsState"><i/>{{phaseLabel[commentsState]}}</span></div><button :disabled="commentsState!=='loading'" @click="release('comments')">완료</button></div>
    </section>
   </aside>
   <div class="preview-column">
    <div class="preview-label"><h2>모바일 상세 화면</h2><span>390px 기준</span></div>
    <div class="preview-frame">
     <div class="app-shell preview-shell" inert>
      <header class="mast"><span class="brand">Moment Seoul</span><div class="mast-actions"><span class="location-trigger">성동구 <I n="RefreshCw" s="14"/></span><span class="person mast-profile"><I n="UserRound" s="20"/></span></div></header>
      <Post :key="runId"/>
     </div>
    </div>
    <p class="preview-note">실제 게시글 컴포넌트를 미리보기로 사용합니다. 테스트는 왼쪽 버튼으로 제어하세요.</p>
   </div>
  </div>
 </div>
</template>

<style scoped>
.test-site{max-width:1040px;margin:0 auto;padding:32px 24px 42px;color:var(--ink)}
.test-header{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:24px;padding-bottom:20px;border-bottom:1px solid #dedee4}
.test-header h1{font-size:clamp(24px,4vw,32px);line-height:1.25;letter-spacing:-.055em}
.test-header p{font-size:13px;color:var(--muted);max-width:275px;line-height:1.5}
.test-brand{font-weight:800;font-size:12px;color:var(--accent);letter-spacing:0;margin-bottom:6px;display:flex;align-items:center;gap:7px}
.test-brand span{font-weight:700;font-size:10px;border:1px solid #f4c7d3;color:var(--accent);padding:1px 6px;border-radius:4px}
.test-layout{display:grid;grid-template-columns:minmax(260px,330px) minmax(0,1fr);gap:28px;align-items:start}
.test-controls{display:grid;gap:12px;position:sticky;top:20px}
.control-card{background:white;border:1px solid #e1e1e7;border-radius:14px;padding:18px;display:grid;gap:12px}
.control-card h2,.preview-label h2{font-size:15px;font-weight:800;letter-spacing:-.02em}
.presets{display:grid;gap:7px}
.presets button{display:flex;align-items:center;gap:9px;padding:11px 12px;border:1px solid var(--line);border-radius:9px;min-height:44px;text-align:left;font-size:14px;font-weight:650;background:#fafafb}
.presets button svg{color:var(--accent)}
.presets button:hover{background:#fcecf1;border-color:#f3cfda}
.control-card label{font-size:13px;color:var(--ink)}
.control-card select{font-size:14px;min-height:42px;padding:8px 10px;background:#fff}
.image-toggle{display:flex;align-items:center;gap:7px;min-height:28px}
.image-toggle input{width:17px;height:17px;min-height:0;accent-color:var(--pink)}
.start-button{background:var(--pink);color:white;font-size:14px;font-weight:750;min-height:46px;border-radius:9px;display:flex;align-items:center;justify-content:center;gap:7px}
.phase-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 0;border-top:1px solid var(--line)}
.phase-row strong{font-size:13px;display:block;margin-bottom:3px}
.phase{font-size:12px;color:var(--muted);display:flex;align-items:center;gap:5px}
.phase i{background:#a2a3aa;width:7px;height:7px;border-radius:50%}
.phase.loading{color:var(--accent)}.phase.loading i{background:var(--pink)}
.phase.done{color:#207652}.phase.done i{background:#259366}
.phase-row button{min-height:40px;padding:0 20px;border-radius:8px;color:var(--accent);border:1px solid #f0c7d4;font-size:13px;font-weight:700;background:#fdf1f5}
.phase-row button:disabled{border-color:var(--line);background:#f6f6f8;color:#767681}
.preview-column{min-width:0;max-width:430px;margin:0 auto;width:100%}
.preview-label{display:flex;gap:12px;justify-content:space-between;align-items:center;margin-bottom:10px}
.preview-label span,.preview-note{font-size:12px;color:var(--muted)}
.preview-frame{--preview-height:760px;width:min(390px,100%);height:var(--preview-height);overflow:auto;overscroll-behavior:contain;background:white;border:1px solid #dedee3;border-radius:18px;box-shadow:0 8px 28px #19191e12;margin:0 auto}
.preview-shell{min-height:100%;max-width:none;border:0;margin:0}
.preview-shell :deep(.detail){min-height:calc(var(--preview-height) - var(--header))}
.preview-note{margin-top:8px;line-height:1.5}
@media(max-width:720px){.test-site{padding:20px 14px 28px}.test-header{align-items:flex-start;flex-direction:column;margin-bottom:16px;padding-bottom:15px}.test-layout{grid-template-columns:1fr;gap:22px}.test-controls{position:static}.control-card{padding:14px}.presets{grid-template-columns:repeat(3,minmax(0,1fr))}.presets button{flex-direction:column;justify-content:center;font-size:12px;text-align:center;padding:7px 3px;gap:4px}.preview-frame{--preview-height:720px}}
</style>
