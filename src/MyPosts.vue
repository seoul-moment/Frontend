<script setup>
import {computed,ref,watch} from 'vue'
import {useApp,isZoneError} from './store'
import {demo,message} from './api'
import PostCard from './PostCard.vue'
const a=useApp(),posts=ref([]),cursor=ref(null),more=ref(false),busy=ref(false),err=ref('')
const shown=computed(()=>demo?a.posts.filter(p=>p.mine):posts.value)
async function load(append=false){
 if(busy.value)return
 const rev=a.visit;busy.value=true;err.value=''
 try{
  const r=await a.request('/posts/me?size=20'+(append?'&cursor='+cursor.value:''))
  if(rev!==a.visit)return
  posts.value=append?[...posts.value,...r.posts]:r.posts;cursor.value=r.nextCursor;more.value=r.hasNext&&r.nextCursor!=null
 }catch(e){if(rev===a.visit){if(isZoneError(e))a.clearZone();else err.value=message(e)}}
 finally{if(rev===a.visit)busy.value=false}
}
// Losing or changing the district cancels the old request in the store.
watch(()=>a.zone?.zoneId,id=>{
 posts.value=[];cursor.value=null;more.value=false;busy.value=false;err.value=''
 if(id&&!demo)load()
},{immediate:true})
</script>
<template><div>
 <div v-if="!demo&&!a.locationReady" class="state-block"><span class="state-icon"><I n="MapPin" s="26"/></span><h2>현재 위치를 확인해 주세요</h2><p>현재 위치한 구에서 쓴 글을 보여드려요.</p><RouterLink class="primary" :to="{path:'/location',query:{next:'/me/posts'}}">위치 확인하기</RouterLink></div>
 <template v-else>
  <p v-if="!demo" class="pad"><small>{{a.name}}에서 쓴 글만 표시해요.</small></p>
  <PostCard v-for="p in shown" :key="p.postId" :p="p" :dated="!demo"/>
  <div v-if="busy" class="loading-line" role="status"><I n="LoaderCircle" s="18" class="spin"/> 내가 쓴 글을 불러오고 있어요</div>
  <div v-else-if="err&&!shown.length" class="state-block"><span class="state-icon"><I n="RefreshCw" s="25"/></span><h2>내가 쓴 글을 불러오지 못했어요</h2><p>{{err}}</p><button class="primary" @click="load()">다시 시도</button></div>
  <div v-else-if="err" class="pad"><p class="error">{{err}}</p><button class="outline" @click="load(true)">다시 시도</button></div>
  <div v-else-if="!shown.length" class="state-block"><h2>현재 구에 작성한 글이 없어요</h2><RouterLink class="primary" to="/posts/new">글쓰기</RouterLink></div>
  <button v-else-if="more" class="outline load-more" @click="load(true)">다음 글 보기</button>
 </template>
</div></template>
