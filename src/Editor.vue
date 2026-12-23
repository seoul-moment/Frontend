<script setup>
import {ref,onMounted,onBeforeUnmount,computed} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {useApp,validateImage} from './store'
import {message,time} from './api'
import PageTitle from './PageTitle.vue'
import UploadError from './UploadError.vue'
const a=useApp(),router=useRouter(),route=useRoute(),id=route.params.id,content=ref(''),files=ref([]),ready=ref(false),busy=ref(false),error=ref(''),limit=ref(''),zone=ref(a.name)
const count=computed(()=>Array.from(content.value).length)
const uploadErrors=ref([])
let fileKey=0,active=true,saved=false
function reportUploadError(reason){if(active&&!uploadErrors.value.includes(reason))uploadErrors.value.push(reason)}
function cooldown(date){limit.value='이 동네에는 '+time(date,true)+'부터 다시 쓸 수 있어요.'}
onMounted(async()=>{try{if(id){const p=await a.post(id);if(!p.mine)throw Error('내 글만 수정할 수 있어요.');content.value=p.content;zone.value=p.zoneName;files.value=p.imageUrls.map(url=>({url,key:++fileKey}))}else{const avail=await a.availability();if(!avail.available)cooldown(avail.availableAt)}ready.value=true}catch(e){error.value=message(e)}})
async function upload(item){
 try{
  const url=await a.upload(item.file)
  if(!url)throw Error('사진을 올리지 못했어요.')
  if(!active||!files.value.includes(item)){if(url.startsWith('blob:'))URL.revokeObjectURL(url);return}
  item.url=url;item.loading=false
 }catch(e){
  const i=files.value.indexOf(item)
  if(!active||i<0)return
  files.value.splice(i,1)
  reportUploadError(message(e)||'사진을 올리지 못했어요.')
 }
}
function attach(e){
 error.value='';const selected=Array.from(e.target.files);e.target.value=''
 const valid=[]
 for(const file of selected){try{validateImage(file);valid.push(file)}catch(e){reportUploadError(message(e))}}
 if(files.value.length+valid.length>5){reportUploadError('사진은 최대 5장까지 첨부할 수 있어요.');return}
 for(const file of valid){files.value.push({file,key:++fileKey,loading:true});upload(files.value.at(-1))}
}
function move(i,j){files.value.splice(j,0,...files.value.splice(i,1))}
function release(f){if(f.file&&f.url?.startsWith('blob:'))URL.revokeObjectURL(f.url)}
function drop(i){release(files.value.splice(i,1)[0])}
onBeforeUnmount(()=>{active=false;if(!saved)files.value.forEach(release)})
async function save(){if(busy.value)return;if(!content.value.trim()||count.value>1000){error.value='본문을 1~1,000자로 입력해 주세요.';return}if(files.value.some(f=>!f.url)){error.value='사진 업로드를 마쳐 주세요.';return}busy.value=true;error.value='';try{const postId=await a.savePost(id,content.value,files.value.map(f=>f.url));saved=true;a.toast(id?'글을 수정했어요.':'동네 글을 올렸어요.');router.replace(id?'/posts/'+postId:'/')}catch(e){if(e.code==='P_006'&&e.data?.availableAt)cooldown(e.data.availableAt);else{error.value=message(e);if(e.code==='Z_003'){a.toast(error.value);router.replace('/location')}}}finally{busy.value=false}}
</script>
<template><section class="editor"><PageTitle :title="id?'글 수정':'새 글'" :zone="zone"/>
 <div v-if="limit" class="state-block tall"><span class="state-icon"><I n="Clock3" s="26"/></span><h2>다음 작성 시간을 확인하세요</h2><p>{{limit}}</p><RouterLink to="/" class="primary">피드로 돌아가기</RouterLink></div>
 <div v-else class="page stack">
 <div class="row by"><span class="person"><img v-if="a.user.profileImageUrl&&a.user.profileImageUrl!=='/images/default-profile.png'" :src="a.user.profileImageUrl" alt=""/><I v-else n="UserRound" s="18"/></span><b>{{a.user.nickname}}</b><span class="role" :class="{visitor:a.user.zone!==zone}">{{a.user.zone===zone?'주민':'방문객'}}</span></div>
 <p v-if="!ready&&!error" class="loading-line">글쓰기 가능 여부를 확인하고 있어요.</p>
 <template v-if="ready">
 <textarea v-model="content" :disabled="busy" rows="6" placeholder="이 동네의 지금을 들려주세요." aria-label="게시글 본문" class="editor-body" @keydown.shift.enter.stop/><small class="align-right" :class="{error:count>1000}">{{count}} / 1,000자</small>
 <b class="label">사진 {{files.length}} / 5</b>
 <div class="uploads">
  <div v-for="(f,i) in files" :key="f.key" class="upload"><div v-if="f.loading" class="upload-image upload-pending" role="status"><I n="LoaderCircle" class="spin" s="23"/><small>업로드 중</small></div><div v-else class="upload-image"><img :src="f.url" :alt="'첨부 '+(i+1)"/><span v-if="i===0" class="upload-state">대표</span></div><div class="row"><button class="icon-button" :disabled="i===0||busy" aria-label="사진 앞으로" @click="move(i,i-1)"><I n="ChevronLeft" s="18"/></button><button class="icon-button" :disabled="i===files.length-1||busy" aria-label="사진 뒤로" @click="move(i,i+1)"><I n="ChevronRight" s="18"/></button><button class="icon-button" :disabled="busy" aria-label="사진 삭제" @click="drop(i)"><I n="X" s="17"/></button></div></div>
  <label v-if="files.length<5" class="add-photo attach"><I n="Plus" s="23"/><input type="file" multiple accept="image/jpeg,image/webp,image/png" :disabled="busy" @change="attach"/><span class="sr">사진 추가</span></label>
 </div>
 <small>JPG, PNG, WebP · 장당 최대 10MB</small>
 </template><p v-if="error" class="error" role="alert">{{error}}</p>
 <div v-if="ready" class="editor-footer"><small>현재 위치는 서버에 저장되고 구 이름만 공개돼요.</small><button class="primary" :disabled="busy||files.some(f=>f.loading)||!content.trim()||count>1000" @click="save"><I v-if="busy" n="LoaderCircle" class="spin" s="18"/>{{busy?'등록 중':id?'수정 저장':zone+'에 등록'}}</button></div>
 </div>
 <UploadError v-if="uploadErrors.length" :messages="uploadErrors" @close="uploadErrors=[]"/>
</section></template>

<style scoped>
.upload-pending{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:6px;color:var(--muted)}
</style>
