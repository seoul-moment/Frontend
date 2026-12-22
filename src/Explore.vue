<script setup>
import {computed,onMounted,ref} from 'vue'
import {useApp} from './store'
import {demo} from './api'
import PageTitle from './PageTitle.vue'
import PostCard from './PostCard.vue'
const a=useApp(),query=ref(a.search||'')
const places=computed(()=>demo?(a.area?.places||[]):[])
const topics=computed(()=>demo&&a.scenario!=='no-trends'?Object.entries(a.posts.reduce((m,p)=>(m[p.topic]=(m[p.topic]||0)+1,m),{})).sort((x,y)=>y[1]-x[1]).slice(0,4):[])
const matches=computed(()=>a.posts.filter(p=>[p.content,p.authorNickname,p.topic].some(t=>String(t||'').includes(query.value.trim()))))
function search(value){query.value=value;a.search=value}
onMounted(()=>{if(!a.posts.length)a.feed()})
</script>
<template><section><PageTitle title="동네 탐색" back-to="/" :zone="a.name"/>
 <div class="pad"><label class="filter"><I n="Search" s="20"/><input type="search" :value="query" @input="search($event.target.value)" :placeholder="a.name+' 장소·게시글 검색'" aria-label="현재 구 게시글 검색"/></label>
 <small v-if="!demo">현재 불러온 글에서 검색합니다.</small>
 <template v-if="!query.trim()">
  <h2 v-if="places.length" class="section-title">인기 장소</h2><div class="place-grid"><button v-for="place in places" :key="place.name" @click="search(place.keyword||place.name)"><img :src="place.image" alt="" loading="lazy"/><b>{{place.name}}</b></button></div>
  <template v-if="topics.length"><h2 class="section-title topic-head"><I n="Sparkles" s="19"/>{{a.name}} 인기 주제</h2><button class="trend" v-for="([topic,n],i) in topics" :key="topic" @click="search(topic)"><small>{{String(i+1).padStart(2,'0')}}</small><span><b>#{{topic}}</b><small>{{n}}개 글 · 시연</small></span><I n="ChevronRight" s="17"/></button></template>
  <h2 class="section-title">최신 동네 글</h2>
 </template>
 <p v-else class="section-title">검색 결과 {{matches.length}}개</p></div>
 <PostCard v-for="p in (query.trim()?matches:a.posts.slice(0,5))" :key="p.postId" :p="p"/>
 <div v-if="a.busy" class="loading-line">동네 글 불러오는 중</div>
 <div v-else-if="a.error" class="state-block"><h2>{{a.error}}</h2><button class="primary" @click="a.feed()">다시 시도</button></div>
 <div v-else-if="!matches.length" class="state-block"><span class="state-icon"><I n="Search" s="25"/></span><h2>{{query?'검색 결과가 없어요':'아직 동네 글이 없어요'}}</h2><p>{{query?'다른 장소나 검색어로 찾아보세요.':'새로운 이야기를 기다리고 있어요.'}}</p><button v-if="query" class="primary" @click="search('')">검색어 지우기</button></div>
 <button v-if="a.more&&!a.busy" class="outline load-more" @click="a.feed(true)">다음 글 불러오기</button>
 </section></template>
