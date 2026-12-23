<script setup>
import {time} from './api'
import LikeButton from './LikeButton.vue'
defineProps({p:{type:Object,required:true},dated:Boolean,likeable:Boolean})
</script>
<template><article class="postrow">
 <RouterLink :to="'/posts/'+p.postId" class="post-link">
  <div class="by row"><span class="person" :class="{visitor:p.residentType==='VISITOR'}"><img v-if="p.authorProfileImageUrl&&p.authorProfileImageUrl!=='/images/default-profile.png'" :src="p.authorProfileImageUrl" alt=""/><I v-else n="UserRound" s="17"/></span><b>{{p.authorNickname}}</b><span class="role" :class="{visitor:p.residentType==='VISITOR'}">{{p.residentType==='RESIDENT'?'주민':'방문객'}}</span><time>{{time(p.createdAt,dated)}}</time><span class="push"></span><I n="ChevronRight" s="16"/></div>
  <p class="post-content">{{p.content}}</p>
  <div v-if="p.thumbnailUrl" class="postpic"><img :src="p.thumbnailUrl" alt="게시글 첨부 사진" loading="lazy"/><span v-if="p.imageCount>1">{{p.imageCount}}장</span></div>
  <div v-if="!likeable" class="counts"><span :class="{liked:p.liked}"><I n="Heart" s="17"/>{{p.likeCount}}</span><span><I n="MessageCircle" s="17"/>{{p.commentCount??0}}</span></div>
 </RouterLink>
 <!-- A button cannot sit inside the link to the post. -->
 <div v-if="likeable" class="counts"><LikeButton :p="p" s="17"/><RouterLink :to="'/posts/'+p.postId" :aria-label="'댓글 '+(p.commentCount??0)+'개 보기'"><I n="MessageCircle" s="17"/>{{p.commentCount??0}}</RouterLink></div>
</article></template>
