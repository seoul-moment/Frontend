<script setup>
import {computed,ref,nextTick} from 'vue'
import {useApp} from './store'
import {demo,time} from './api'
import PageTitle from './PageTitle.vue'
import Mascot from './Mascot.vue'
const a=useApp(),input=ref()
const missing=computed(()=>(a.reply?.ids?.length||0)>a.sources.length)
function fill(q){a.asked=q;input.value?.focus()}
async function send(){if(!a.asked.trim()||a.asking)return;await a.ask();await nextTick()}
function edit(){const t=a.asked;a.resetAnswer();a.asked=t;nextTick(()=>input.value?.focus())}
</script>
<template><section class="chat">
 <PageTitle title="AI 챗봇 설이" back-to="/" :zone="a.name"/>
 <div class="chat-body pad">
  <div v-if="!a.asking&&!a.reply&&!a.tip" class="chat-welcome"><Mascot :size="190"/><h2>{{a.name}}에서 뭘 찾고 계세요?</h2><p>{{demo?'설이가 동네 글을 읽고 근거와 함께 알려드려요.':'AI 추천 기능을 준비하고 있어요.'}}</p><div v-if="demo" class="chips"><button v-for="(q,i) in a.area?.questions||[]" :key="q.text" @click="fill(q.text)">{{a.area.topics[i]}}</button></div></div>
  <template v-else>
   <div class="user-bubble">{{a.sentQuestion||a.asked}}</div>
   <div class="row ai-by"><Mascot :size="40" avatar/><b>설이</b><small class="push" v-if="demo">시연</small></div>
   <div v-if="a.asking" class="stack"><p class="loading-line"><I n="LoaderCircle" class="spin" s="18"/>{{a.name}} 글을 확인하고 있어요.</p><div class="skeleton-line"/><div class="skeleton-line short"/></div>
   <div v-else-if="a.tip" class="stack" role="status"><h2>{{a.tip}}</h2><p v-if="a.chatStatus==='429'">내일 다시 질문하거나 동네 글을 확인해 보세요.</p><p v-else>같은 질문을 다시 보내거나 질문을 바꿔 보세요.</p><RouterLink v-if="a.chatStatus==='429'" class="primary" to="/">동네 글 보기</RouterLink><button v-else class="primary" @click="send">다시 시도</button><button class="textbtn" @click="edit">질문 고치기</button></div>
   <div v-else-if="a.reply" class="answer">
    <template v-if="missing"><h2>추천 근거가 사라졌어요</h2><p>참고한 게시글을 더 이상 확인할 수 없어요.</p><button class="primary" @click="edit">다시 질문하기</button></template>
    <template v-else><h2>{{a.reply.title}}</h2><p>{{a.reply.detail}}</p><template v-if="a.sources.length"><h3>추천 근거 {{a.sources.length}}개</h3><RouterLink v-for="p in a.sources" :id="'cite'+p.postId" :key="p.postId" class="citation" :to="'/posts/'+p.postId"><img v-if="p.thumbnailUrl" :src="p.thumbnailUrl" alt=""/><span><small>{{p.authorNickname}} · {{time(p.createdAt)}}</small><b>{{p.content}}</b></span><I n="ChevronRight" s="17"/></RouterLink></template><RouterLink v-else class="outline" to="/">{{a.name}} 최신 글 보기</RouterLink><button class="textbtn" @click="edit">질문 고치기</button></template>
   </div>
  </template>
 </div>
 <form class="chat-composer" @submit.prevent="send"><div class="composer-line"><input ref="input" v-model="a.asked" maxlength="200" :disabled="!demo||a.asking||a.chatStatus==='429'" :placeholder="a.name+'에 대해 물어보세요'" aria-label="AI 질문"/><button class="send" aria-label="질문하기" :disabled="!demo||!a.asked.trim()||a.asking||a.chatStatus==='429'"><I n="SendHorizontal" s="20"/></button></div><small>{{a.asked.length}} / 200자 <span v-if="demo"> · 오늘 남은 질문 {{a.remaining}} / 20</span></small></form>
 </section></template>

