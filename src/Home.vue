<script setup>
import {computed,onMounted,ref,watch} from 'vue'
import {useApp} from './store'
import {demo,time} from './api'
import Mascot from './Mascot.vue'
import PostCard from './PostCard.vue'
const a=useApp(), sort=ref('recent')
const shown=computed(()=>sort.value==='popular'?[...a.posts].sort((p,q)=>q.likeCount-p.likeCount):a.posts)
onMounted(()=>{if(!a.posts.length&&!a.busy&&!a.error)a.feed()})
// Refresh on every visit and whenever the district changes.
watch(()=>a.zone?.zoneId,id=>{if(id)a.loadBrief()},{immediate:true})
</script>
<template><section class="home">
 <div class="pad">
  <div class="zone-line"><strong>{{a.name}}</strong><span class="role" :class="{visitor:a.name!==a.user?.zone}">{{a.name===a.user?.zone?'주민':'방문객'}}</span><span class="push"/><small v-if="demo">시연 · 15:20 기준</small></div>
  <div class="brief" v-if="demo&&a.scenario!=='brief-error'">
   <Mascot :size="76"/><div><h2>AI 동네 브리핑</h2><p>{{a.scenario==='empty'?'아직 동네에 올라온 이야기가 없어요.':a.area?.summary?.join(' ')||'아직 동네에 올라온 이야기가 없어요.'}}</p><RouterLink to="/ask" class="textbtn">설이에게 물어보기 <I n="ArrowRight" s="15"/></RouterLink></div>
  </div>
  <div v-else-if="!demo&&(a.brief||!a.briefError)" class="brief" :aria-busy="a.briefBusy">
   <Mascot :size="76"/><div><h2>AI 동네 브리핑</h2><p role="status">{{a.brief?.summary||'동네 글을 읽고 있어요.'}}</p><small v-if="a.brief" class="muted">{{time(a.brief.generatedAt)}} 기준</small><div><RouterLink to="/ask" class="textbtn">설이에게 물어보기 <I n="ArrowRight" s="15"/></RouterLink></div></div>
  </div>
  <div v-else class="brief-error"><b>브리핑을 불러오지 못했어요.</b><p>동네 글은 계속 볼 수 있어요.</p><button class="textbtn" @click="demo?a.scenario='':a.loadBrief()">다시 시도</button></div>
 </div>
 <div class="sort-tabs"><button :class="{selected:sort==='recent'}" @click="sort='recent'">최신순</button><button v-if="demo" :class="{selected:sort==='popular'}" @click="sort='popular'">인기순</button></div>
 <div v-if="a.busy&&!a.posts.length" class="skeletons" role="status" aria-label="동네 글 불러오는 중"><div v-for="i in 2" :key="i" class="skeleton-post"><span/><span/><span/></div></div>
 <div v-else-if="a.error&&!a.posts.length" class="state-block"><span class="state-icon"><I n="RefreshCw" s="25"/></span><h2>동네 글을 불러오지 못했어요</h2><p>{{a.error}}</p><button class="primary" @click="a.feed()">다시 시도</button></div>
 <div v-else-if="!shown.length" class="state-block"><span class="state-icon"><I n="PenLine" s="26"/></span><h2>아직 동네 글이 없어요</h2><p>지금 보이는 동네의 풍경을 이웃에게 들려주세요.</p><RouterLink class="primary" to="/posts/new">첫 글 쓰기</RouterLink></div>
 <PostCard v-for="p in shown" :key="p.postId" :p="p"/>
 <div v-if="a.busy&&a.posts.length" class="loading-line" role="status"><I n="LoaderCircle" s="18" class="spin"/> 다음 글 불러오고 있어요</div>
 <div v-else-if="a.error&&a.posts.length" class="pad"><p class="error">{{a.error}}</p><button class="outline" @click="a.feed(true)">다시 시도</button></div>
 <button v-else-if="a.more" class="outline load-more" @click="a.feed(true)">다음 글 보기</button>
</section></template>


