<script setup>
import {computed,onBeforeUnmount,onMounted,reactive,ref,watch} from 'vue'
import {useApp} from './store'
import {demo} from './api'
import {usePostList} from './postList'
import PageTitle from './PageTitle.vue'
import PostCard from './PostCard.vue'
const a=useApp(),query=ref(a.search||''),keyword=computed(()=>query.value.trim())
const places=computed(()=>demo?(a.area?.places||[]):(a.places||[]))
const topics=computed(()=>demo&&a.scenario!=='no-trends'?Object.entries(a.posts.reduce((m,p)=>(m[p.topic]=(m[p.topic]||0)+1,m),{})).sort((x,y)=>y[1]-x[1]).slice(0,4):[])
const found=reactive(usePostList(()=>'/posts?size=20&keyword='+encodeURIComponent(keyword.value)))
const view=computed(()=>!demo&&keyword.value?found:{busy:a.busy,error:a.error,more:demo&&a.more,load:a.feed})
const matches=computed(()=>demo?a.posts.filter(p=>[p.content,p.authorNickname,p.topic].some(t=>String(t||'').includes(keyword.value))):found.posts)
const shown=computed(()=>keyword.value?matches.value:a.posts.slice(0,5))
let timer
function search(value){query.value=value;a.search=value}
// Wait for typing to pause; show the loading state right away.
function find(delay){
 clearTimeout(timer);found.reset()
 if(demo||!keyword.value)return
 found.busy=true;timer=setTimeout(()=>found.load(),delay)
}
watch(keyword,()=>find(300))
// App remounts this page when the district changes.
onMounted(()=>{if(!a.posts.length)a.feed();a.loadPlaces();find(0)})
onBeforeUnmount(()=>clearTimeout(timer))
</script>
<template><section><PageTitle title="동네 탐색" back-to="/" :zone="a.name"/>
 <div class="pad"><label class="filter"><I n="Search" s="20"/><input type="search" :value="query" @input="search($event.target.value)" maxlength="50" :placeholder="a.name+' 장소·게시글 검색'" aria-label="현재 구 게시글 검색"/></label>
 <template v-if="!keyword">
  <template v-if="demo"><h2 v-if="places.length" class="section-title">인기 장소</h2><div class="place-grid"><button v-for="place in places" :key="place.name" @click="search(place.keyword||place.name)"><img :src="place.image" alt="" loading="lazy"/><b>{{place.name}}</b></button></div></template>
  <template v-else-if="places.length||a.placesBusy||a.placesError"><h2 class="section-title">인기 장소</h2>
   <button v-for="(place,i) in places" :key="place.name" class="trend" @click="search(place.name)"><small>{{String(i+1).padStart(2,'0')}}</small><span><b>{{place.name}}</b><small>{{place.postCount}}개 글</small></span><I n="ChevronRight" s="17"/></button>
   <p v-if="!places.length&&a.placesBusy" class="loading-line" role="status"><I n="LoaderCircle" s="18" class="spin"/> 동네 글에서 찾고 있어요</p>
   <div v-else-if="!places.length"><p class="muted">인기 장소를 불러오지 못했어요.</p><button class="textbtn" @click="a.loadPlaces()">다시 시도</button></div>
  </template>
  <template v-if="topics.length"><h2 class="section-title topic-head"><I n="Sparkles" s="19"/>{{a.name}} 인기 주제</h2><button class="trend" v-for="([topic,n],i) in topics" :key="topic" @click="search(topic)"><small>{{String(i+1).padStart(2,'0')}}</small><span><b>#{{topic}}</b><small>{{n}}개 글 · 시연</small></span><I n="ChevronRight" s="17"/></button></template>
  <h2 class="section-title">최신 동네 글</h2>
 </template>
 <p v-else-if="demo||matches.length||(!found.busy&&!found.error)" class="section-title">검색 결과 {{matches.length}}개{{!demo&&found.more?' 이상':''}}</p></div>
 <PostCard v-for="p in shown" :key="p.postId" :p="p" :dated="!demo&&!!keyword"/>
 <div v-if="view.busy" class="loading-line" role="status">{{keyword&&!demo?'검색하고 있어요':'동네 글 불러오는 중'}}</div>
 <div v-else-if="view.error" class="state-block"><h2>{{view.error}}</h2><button class="primary" @click="view.load(shown.length>0&&!!keyword)">다시 시도</button></div>
 <div v-else-if="!shown.length" class="state-block"><span class="state-icon"><I n="Search" s="25"/></span><h2>{{keyword?'검색 결과가 없어요':'아직 동네 글이 없어요'}}</h2><p>{{keyword?'다른 장소나 검색어로 찾아보세요.':'새로운 이야기를 기다리고 있어요.'}}</p><button v-if="keyword" class="primary" @click="search('')">검색어 지우기</button></div>
 <button v-if="view.more&&!view.busy&&!view.error" class="outline load-more" @click="view.load(true)">다음 글 불러오기</button>
 </section></template>
