<script setup>
import {computed,nextTick,ref,watch} from 'vue'
import {useApp} from './store'
import {demo,time} from './api'
import PageTitle from './PageTitle.vue'
import Mascot from './Mascot.vue'
const a=useApp(),input=ref(),turns=ref([])
const last=computed(()=>a.messages.length-1)
const limited=computed(()=>a.messages.at(-1)?.status==='429')
const sources=r=>r.posts||r.ids.map(id=>a.posts.find(p=>p.postId===id)).filter(Boolean)
const missing=r=>!!r.ids&&r.ids.length>sources(r).length
const focus=()=>nextTick(()=>input.value?.focus())
function fill(q){a.asked=q;focus()}
function edit(){a.editQuestion();focus()}
function restart(){a.resetChat();focus()}
// 질문을 보낼 때와 답변을 받을 때 마지막 질문이 보이도록 이동한다.
watch(()=>a.asking,()=>turns.value.at(-1)?.scrollIntoView({block:'start'}),{flush:'post'})
</script>
<template><section class="chat">
 <PageTitle title="AI 챗봇 설이" back-to="/" :zone="a.name"/>
 <div class="chat-body pad">
  <div v-if="!a.messages.length" class="chat-welcome"><Mascot :size="190"/><h2>{{a.name}}에서 뭘 찾고 계세요?</h2><p>설이가 동네 글을 읽고 근거와 함께 알려드려요.</p><div v-if="demo" class="chips"><button v-for="(q,i) in a.area?.questions||[]" :key="q.text" @click="fill(q.text)">{{a.area.topics[i]}}</button></div></div>
  <template v-else>
   <button class="textbtn chat-restart" :disabled="a.asking" @click="restart"><I n="RotateCcw" s="15"/>새 대화</button>
   <div class="chat-log" role="log" aria-label="설이와 나눈 대화">
    <div v-for="(m,i) in a.messages" :key="i" ref="turns" class="chat-turn">
     <div class="user-bubble">{{m.question}}</div>
     <div class="row ai-by"><Mascot :size="40" avatar/><b>설이</b><small class="push" v-if="demo">시연</small></div>
     <div v-if="m.tip" class="stack"><h2>{{m.tip}}</h2><p v-if="m.status==='429'">내일 다시 질문하거나 동네 글을 확인해 보세요.</p><p v-else>같은 질문을 다시 보내거나 질문을 바꿔 보세요.</p><template v-if="i===last"><RouterLink v-if="m.status==='429'" class="primary" to="/">동네 글 보기</RouterLink><button v-else class="primary" @click="a.retry()">다시 시도</button><button class="textbtn" @click="edit">질문 고치기</button></template></div>
     <div v-else-if="m.reply" class="answer">
      <template v-if="missing(m.reply)"><h2>추천 근거가 사라졌어요</h2><p>참고한 게시글을 더 이상 확인할 수 없어요.</p><button v-if="i===last" class="primary" @click="edit">다시 질문하기</button></template>
      <template v-else><h2>{{m.reply.title}}</h2><p>{{m.reply.detail}}</p><template v-if="sources(m.reply).length"><h3>추천 근거 {{sources(m.reply).length}}개</h3><RouterLink v-for="p in sources(m.reply)" :id="i===last?'cite'+p.postId:null" :key="p.postId" class="citation" :to="'/posts/'+p.postId"><img v-if="p.thumbnailUrl" :src="p.thumbnailUrl" alt=""/><span><small>{{p.authorNickname}} · {{time(p.createdAt,!demo)}}</small><b>{{p.content}}</b></span><I n="ChevronRight" s="17"/></RouterLink></template><RouterLink v-else-if="i===last" class="outline" to="/">{{a.name}} 최신 글 보기</RouterLink></template>
     </div>
     <div v-else class="stack"><p class="loading-line"><I n="LoaderCircle" class="spin" s="18"/>{{a.name}} 글을 확인하고 있어요.</p><div class="skeleton-line"/><div class="skeleton-line short"/></div>
    </div>
   </div>
  </template>
 </div>
 <form class="chat-composer" @submit.prevent="a.ask()"><div class="composer-line"><input ref="input" v-model="a.asked" maxlength="200" :disabled="a.asking||limited" :placeholder="a.messages.length?'이어서 물어보세요':a.name+'에 대해 물어보세요'" aria-label="AI 질문"/><button class="send" aria-label="질문하기" :disabled="!a.asked.trim()||a.asking||limited"><I n="SendHorizontal" s="20"/></button></div><small>{{a.asked.length}} / 200자 <span v-if="a.remaining!=null"> · 오늘 남은 질문 {{a.remaining}} / 20</span></small></form>
 </section></template>
<style scoped>
.chat-restart{align-self:flex-end;margin:-10px 0 -8px}
.chat-restart:disabled{color:var(--muted)}
.chat-log{display:grid;grid-template-columns:minmax(0,1fr);gap:30px}
.chat-turn{display:flex;flex-direction:column;gap:15px;min-width:0;scroll-margin-top:calc(var(--header) + env(safe-area-inset-top,0px) + 12px)}
</style>
