<script setup>
import {onMounted,ref,computed,watch} from 'vue'
import {useApp} from './store'
import {time,message,demo} from './api'
import {useRouter,useRoute} from 'vue-router'
import PageTitle from './PageTitle.vue'
import ImageGallery from './ImageGallery.vue'
import LikeButton from './LikeButton.vue'
import DetailSkeleton from './DetailSkeleton.vue'
const a=useApp(),router=useRouter(),route=useRoute(),p=ref(),err=ref(''),status=ref(0),busy=ref(false),content=ref(''),reply=ref(null),editing=ref(null),modal=ref(''),target=ref(null),input=ref()
const loaded=ref([]),commentsBusy=ref(false),commentsError=ref('')
const comments=computed(()=>!demo?loaded.value:p.value?a.listComments(p.value):[])
const ordered=computed(()=>comments.value.filter(c=>!c.parent).flatMap(c=>[c,...comments.value.filter(x=>x.parent===c.id)]))
const replyPrefix=computed(()=>reply.value?.parent?'@'+reply.value.nickname+' ':'')
const commentLimit=computed(()=>500-replyPrefix.value.length)
const tooLong=computed(()=>content.value.trim().length>commentLimit.value)
watch([content,input],()=>{const el=input.value;if(el){el.style.height='auto';el.style.height=Math.min(el.scrollHeight,140)+'px'}},{flush:'post'})
const previewHasImage=computed(()=>a.posts.some(post=>String(post.postId)===String(route.params.id)&&(post.imageCount>0||post.imageUrls?.length>0)))
const commentsPending=computed(()=>!p.value||(commentsBusy.value&&(demo||!ordered.value.length)))
const previewLoading=demo&&a.scenario==='post-loading'
onMounted(async()=>{try{if(demo&&a.scenario==='post-forbidden')throw Object.assign(Error('현재 위치에서 열 수 없어요.'),{status:403});if(previewLoading)await new Promise(resolve=>setTimeout(resolve,1200));p.value=await a.post(route.params.id);loadComments()}catch(e){err.value=message(e);status.value=e.status||0}})
let latest=0
async function loadComments(){
 if(demo){if(previewLoading||a.scenario==='comments-loading'){commentsBusy.value=true;await new Promise(resolve=>setTimeout(resolve,1600));commentsBusy.value=false}return}
 const id=++latest;commentsBusy.value=true;commentsError.value=''
 try{const list=await a.fetchComments(p.value);if(id===latest)loaded.value=list}
 catch(e){if(id===latest)commentsError.value=message(e)}
 finally{if(id===latest)commentsBusy.value=false}
}
function photoOf(c){const url=demo?c.mine&&a.user.profileImageUrl:c.image;return url!=='/images/default-profile.png'&&url}
let draft=''
// Editing borrows the composer; the unfinished comment comes back afterwards.
function edit(c){if(busy.value)return;if(!editing.value)draft=content.value;modal.value='';reply.value=null;editing.value=c;content.value=c.content;err.value='';input.value?.focus()}
function stopEdit(){editing.value=null;content.value=draft;draft=''}
async function saveEdit(){const text=content.value.trim();if(text!==editing.value.content){await a.editComment(editing.value,text);a.toast('댓글을 수정했어요.');loadComments()}stopEdit()}
function answer(c){if(busy.value)return;if(editing.value)stopEdit();reply.value=c;err.value='';input.value?.focus()}
function composerEnter(event){if(event.shiftKey||event.isComposing||event.keyCode===229)return;event.preventDefault();send()}
async function send(){if(busy.value||!content.value.trim()||tooLong.value)return;busy.value=true;err.value='';try{if(editing.value){await saveEdit();return}await a.addComment(p.value,replyPrefix.value+content.value.trim(),reply.value?.id);content.value='';reply.value=null;if(!demo){a.toast('댓글을 등록했어요.');loadComments()}}catch(e){err.value=message(e)}finally{busy.value=false}}
async function remove(){busy.value=true;try{if(modal.value==='delete'){await a.remove(p.value.postId);modal.value='';a.toast('글을 삭제했어요.');router.replace('/')}else{await a.deleteComment(p.value,target.value);modal.value='';if([reply.value?.id,reply.value?.parent].includes(target.value.id))reply.value=null;if([editing.value?.id,editing.value?.parent].includes(target.value.id))stopEdit();loadComments()}}catch(e){err.value=message(e)}finally{busy.value=false}}
</script>
<template><section class="detail">
 <PageTitle title="게시글" :zone="a.name"/>
 <div v-if="!p&&err" class="state-block tall"><span class="state-icon"><I :n="status===403?'MapPin':'FileText'" s="26"/></span><h2>{{status===403?'현재 위치에서 열 수 없어요':status===404?'게시글을 찾을 수 없어요':'게시글을 불러오지 못했어요'}}</h2><p>{{err}}</p><RouterLink class="primary" to="/">현재 동네 피드로</RouterLink></div>
 <template v-else>
  <DetailSkeleton v-if="!p" part="post" :with-image="previewHasImage"/>
  <article v-else class="page stack detail-post">
   <div class="row by"><span class="person" :class="{visitor:p.residentType==='VISITOR'}"><img v-if="p.authorProfileImageUrl&&p.authorProfileImageUrl!=='/images/default-profile.png'" :src="p.authorProfileImageUrl" alt=""/><I v-else n="UserRound" s="18"/></span><b>{{p.authorNickname}}</b><span class="role" :class="{visitor:p.residentType==='VISITOR'}">{{p.residentType==='RESIDENT'?'주민':'방문객'}}</span><time>{{time(p.createdAt)}}</time><small v-if="p.edited">수정됨</small><button v-if="p.mine" class="icon-button push" aria-label="내 글 더보기" @click="modal='menu'"><I n="Ellipsis"/></button></div>
   <p class="fulltext">{{p.content}}</p>
   <ImageGallery v-if="p.imageUrls?.length" :images="p.imageUrls"/>
   <div class="counts"><LikeButton :p="p"/><span><I n="MessageCircle" s="19"/> {{p.commentCount??comments.length}}</span></div>
  </article>
  <div class="comments page" :aria-busy="commentsPending"><h2>댓글 {{p&&!commentsPending&&(demo||comments.length)?comments.length:''}}</h2>
   <div v-if="commentsError"><p class="error">{{commentsError}}</p><button class="textbtn" @click="loadComments">댓글 다시 불러오기</button></div>
   <DetailSkeleton v-else-if="commentsPending" part="comments"/>
   <p v-else-if="!ordered.length" class="muted">첫 댓글을 남겨 보세요.</p>
   <template v-if="!commentsPending"><div v-for="c in ordered" :key="c.id" class="comment" :class="{nested:c.parent}"><template v-if="c.deleted"><small>삭제된 댓글입니다.</small></template><template v-else><div class="row by"><span class="person small"><img v-if="photoOf(c)" :src="photoOf(c)" alt=""/><I v-else n="UserRound" s="14"/></span><b>{{c.nickname}}</b><span v-if="c.residentType" class="role" :class="{visitor:c.residentType==='VISITOR'}">{{c.residentType==='RESIDENT'?'주민':'방문객'}}</span><time>{{c.at}}</time><small v-if="c.edited">수정됨</small><button v-if="c.mine" class="icon-button push" aria-label="내 댓글 더보기" @click="err='';target=c;modal='comment-menu'"><I n="Ellipsis" s="18"/></button></div><p>{{c.content}} <button class="textbtn" :disabled="busy" @click="answer(c)">답글</button></p></template></div></template>
   <p v-if="err" class="error" role="alert">{{err}}</p>
  </div>
  <form v-if="p" class="detail-composer" @submit.prevent="send"><div v-if="editing" class="reply-to row"><span>댓글 수정 중</span><button type="button" class="icon-button push" aria-label="수정 취소" :disabled="busy" @click="stopEdit"><I n="X" s="16"/></button></div><div v-else-if="reply" class="reply-to row"><span>@{{reply.nickname}}에게 답글</span><button type="button" class="icon-button push" aria-label="답글 취소" :disabled="busy" @click="reply=null"><I n="X" s="16"/></button></div><p v-if="tooLong" class="error" role="alert">{{commentLimit}}자 이내로 입력해 주세요.</p><div class="composer-line"><textarea ref="input" v-model="content" rows="1" :maxlength="commentLimit" aria-label="댓글" :placeholder="reply?`답글을 입력하세요 (${commentLimit}자)`:'댓글을 입력하세요 (500자)'" @keydown.enter="composerEnter"/><button class="send" :aria-label="editing?'댓글 수정 완료':'댓글 등록'" :disabled="busy||!content.trim()||tooLong"><I n="SendHorizontal" s="20"/></button></div></form>
 </template>
 <div v-if="modal" class="modal-shade" @click.self="modal=''"><section v-if="modal==='menu'" class="modal sheet" role="dialog" aria-modal="true" aria-label="내 글 더보기"><RouterLink class="setting" :to="'/posts/'+p.postId+'/edit'"><I n="Pencil"/> 글 수정</RouterLink><button class="setting" @click="modal='delete'"><I n="Trash2"/> 글 삭제</button><button class="outline" @click="modal=''">취소</button></section><section v-else-if="modal==='comment-menu'" class="modal sheet" role="dialog" aria-modal="true" aria-label="내 댓글 더보기"><button class="setting" @click="edit(target)"><I n="Pencil"/> 댓글 수정</button><button class="setting" @click="modal='comment'"><I n="Trash2"/> 댓글 삭제</button><button class="outline" @click="modal=''">취소</button></section><section v-else class="modal" role="dialog" aria-modal="true" aria-label="삭제 확인"><h2>{{modal==='delete'?'이 글을 삭제할까요?':'댓글을 삭제할까요?'}}</h2><p>{{modal==='delete'?'달린 댓글도 모두 삭제돼요.':demo?'이 댓글에 달린 답글은 남아요.':comments.some(c=>c.parent===target.id)?'달린 답글도 모두 삭제돼요.':'삭제하면 되돌릴 수 없어요.'}}</p><p v-if="err" class="error">{{err}}</p><div class="row buttons"><button class="outline" @click="modal=''">취소</button><button class="danger" :disabled="busy" @click="remove">삭제</button></div></section></div>
</section></template>
<style scoped>
.comment p{white-space:pre-wrap;overflow-wrap:anywhere}
.detail-composer .composer-line{align-items:flex-end;border-radius:22px}
.detail-composer textarea{display:block;box-sizing:border-box;min-height:44px;max-height:140px;border:0;border-radius:0;padding:10px 0;font-size:16px;line-height:24px;resize:none;overflow-y:auto;background:transparent}
</style>
