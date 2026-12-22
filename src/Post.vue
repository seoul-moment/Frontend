<script setup>
import {onMounted,ref,computed} from 'vue'
import {useApp} from './store'
import {time,message,demo} from './api'
import {useRouter,useRoute} from 'vue-router'
import PageTitle from './PageTitle.vue'
const a=useApp(),router=useRouter(),route=useRoute(),p=ref(),err=ref(''),status=ref(0),busy=ref(false),photo=ref(0),content=ref(''),reply=ref(null),modal=ref(''),target=ref(null),input=ref()
const comments=computed(()=>p.value?a.listComments(p.value):[])
const ordered=computed(()=>comments.value.filter(c=>!c.parent).flatMap(c=>[c,...comments.value.filter(x=>x.parent===c.id)]))
onMounted(async()=>{try{if(demo&&a.scenario==='post-forbidden')throw Object.assign(Error('현재 위치에서 열 수 없어요.'),{status:403});p.value=await a.post(route.params.id)}catch(e){err.value=message(e);status.value=e.status||0}})
function answer(c){reply.value=c;input.value?.focus()}
async function send(){if(busy.value||!content.value.trim())return;busy.value=true;err.value='';try{await a.addComment(p.value,content.value.trim(),reply.value?.parent||reply.value?.id);content.value='';reply.value=null;if(!demo)a.toast('댓글을 등록했어요. 댓글 목록 조회 기능은 준비 중이에요.')}catch(e){err.value=message(e)}finally{busy.value=false}}
async function remove(){busy.value=true;try{if(modal.value==='delete'){await a.remove(p.value.postId);modal.value='';a.toast('글을 삭제했어요.');router.replace('/')}else{await a.deleteComment(p.value,target.value);modal.value=''}}catch(e){err.value=message(e)}finally{busy.value=false}}
</script>
<template><section class="detail">
 <PageTitle title="게시글" :zone="a.name"/>
 <div v-if="!p&&err" class="state-block tall"><span class="state-icon"><I :n="status===403?'MapPin':'FileText'" s="26"/></span><h2>{{status===403?'현재 위치에서 열 수 없어요':status===404?'게시글을 찾을 수 없어요':'게시글을 불러오지 못했어요'}}</h2><p>{{err}}</p><RouterLink class="primary" to="/">현재 동네 피드로</RouterLink></div>
 <div v-else-if="!p" class="loading-line"><I n="LoaderCircle" class="spin"/> 글을 불러오고 있어요.</div>
 <template v-else>
  <article class="page stack detail-post">
   <div class="row by"><span class="person" :class="{visitor:p.residentType==='VISITOR'}"><img v-if="p.authorProfileImageUrl&&p.authorProfileImageUrl!=='/images/default-profile.png'" :src="p.authorProfileImageUrl" alt=""/><I v-else n="UserRound" s="18"/></span><b>{{p.authorNickname}}</b><span class="role" :class="{visitor:p.residentType==='VISITOR'}">{{p.residentType==='RESIDENT'?'주민':'방문객'}}</span><time>{{time(p.createdAt)}}</time><button v-if="p.mine" class="icon-button push" aria-label="내 글 더보기" @click="modal='menu'"><I n="Ellipsis"/></button></div>
   <p class="fulltext">{{p.content}}</p>
   <template v-if="p.imageUrls?.length"><div class="gallery"><img :src="p.imageUrls[photo]" alt="첨부 사진" class="fullimg"/><button v-if="photo>0" class="prev icon-button" aria-label="이전 사진" @click="photo--"><I n="ChevronLeft"/></button><button v-if="photo<p.imageUrls.length-1" class="next icon-button" aria-label="다음 사진" @click="photo++"><I n="ChevronRight"/></button></div><small class="center">{{photo+1}} / {{p.imageUrls.length}}</small></template>
   <div class="counts"><button :aria-pressed="!!p.liked" :disabled="!demo" :class="{liked:p.liked}" @click="a.toggleLike(p)" aria-label="좋아요"><I n="Heart" s="19"/> {{p.likeCount}}</button><span><I n="MessageCircle" s="19"/> {{p.commentCount??comments.length}}</span></div>
  </article>
  <div class="comments page"><h2>댓글 {{demo?comments.length:''}}</h2><small v-if="!demo">댓글 목록은 준비 중이에요. 댓글 작성은 가능합니다.</small>
   <p v-else-if="!ordered.length" class="muted">첫 댓글을 남겨 보세요.</p>
   <div v-for="c in ordered" :key="c.id" class="comment" :class="{nested:c.parent}"><template v-if="c.deleted"><small>삭제된 댓글입니다.</small></template><template v-else><div class="row by"><span class="person small"><img v-if="c.mine&&a.user.profileImageUrl&&a.user.profileImageUrl!=='/images/default-profile.png'" :src="a.user.profileImageUrl" alt=""/><I v-else n="UserRound" s="14"/></span><b>{{c.nickname}}</b><span class="role" :class="{visitor:c.residentType==='VISITOR'}">{{c.residentType==='RESIDENT'?'주민':'방문객'}}</span><time>{{c.at}}</time><button v-if="c.mine" class="icon-button push" aria-label="내 댓글 삭제" @click="target=c;modal='comment'"><I n="Ellipsis" s="18"/></button></div><p>{{c.content}} <button v-if="!c.parent" class="textbtn" @click="answer(c)">답글</button></p></template></div>
   <p v-if="err" class="error" role="alert">{{err}}</p>
  </div>
  <form class="detail-composer" @submit.prevent="send"><div v-if="reply" class="reply-to row"><span>@{{reply.nickname}}에게 답글</span><button type="button" class="icon-button push" aria-label="답글 취소" @click="reply=null"><I n="X" s="16"/></button></div><div class="composer-line"><input ref="input" v-model="content" maxlength="500" aria-label="댓글" placeholder="댓글을 입력하세요 (500자)"/><button class="send" aria-label="댓글 등록" :disabled="busy||!content.trim()"><I n="SendHorizontal" s="20"/></button></div></form>
 </template>
 <div v-if="modal" class="modal-shade" @click.self="modal=''"><section v-if="modal==='menu'" class="modal sheet" role="dialog" aria-modal="true" aria-label="내 글 더보기"><RouterLink class="setting" :to="'/posts/'+p.postId+'/edit'"><I n="Pencil"/> 글 수정</RouterLink><button class="setting" @click="modal='delete'"><I n="Trash2"/> 글 삭제</button><button class="outline" @click="modal=''">취소</button></section><section v-else class="modal" role="dialog" aria-modal="true" aria-label="삭제 확인"><h2>{{modal==='delete'?'이 글을 삭제할까요?':'댓글을 삭제할까요?'}}</h2><p>{{modal==='delete'?'달린 댓글도 모두 삭제돼요.':'이 댓글에 달린 답글은 남아요.'}}</p><p v-if="err" class="error">{{err}}</p><div class="row buttons"><button class="outline" @click="modal=''">취소</button><button class="danger" :disabled="busy" @click="remove">삭제</button></div></section></div>
</section></template>
