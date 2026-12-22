<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useApp } from './store'
import { demo, message } from './api'
const a=useApp(), route=useRoute(), router=useRouter()
const menu=ref(false), offline=ref(!navigator.onLine)
const locationError=ref(''), locationCode=ref('')
const locationTitle=computed(()=>locationCode.value==='GPS_DENIED'?'위치 권한이 필요해요':locationCode.value==='Z_003'?'서울에서만 이용할 수 있어요':'현재 위치를 찾지 못했어요')
const nav= computed(()=>!!a.user && a.locationReady && !['/login','/signup','/location'].includes(route.path) && !/^\/posts\/(new|\d+)/.test(route.path))
const tabs=[['/','홈','House'],['/explore','탐색','Navigation'],['/posts/new','글쓰기','Plus'],['/ask','설이','MessageCircleMore'],['/me','MY','UserRound']]
function active(path){return path==='/'?['/','/posts'].includes(route.path):route.path.startsWith(path)}
async function recheck(){
 if(a.checking||!a.user||route.path==='/location')return
 menu.value=false;a.checking=true
 try{
  const changed=await a.locate()
  if(!a.user)return
  if(changed&&route.path.startsWith('/posts/'))await router.replace('/')
  if(!demo&&!a.busy)await a.feed()
  if(!a.locationReady)throw Error(a.error||'현재 위치를 다시 확인해 주세요.')
  locationError.value='';locationCode.value=''
 }catch(e){
  if(!a.user||e.name==='AbortError')return
  locationError.value=message(e);locationCode.value=e.code||''
  if(a.locationReady)a.clearZone()
 }finally{a.checking=false}
}
function connection(){
 offline.value=!navigator.onLine
 if(!demo&&a.user&&route.path!=='/location'){
  if(offline.value){locationError.value='인터넷 연결 후 위치를 다시 확인해 주세요.';locationCode.value='';a.clearZone()}
  else recheck()
 }
}
async function resume(){if(!demo&&a.user&&document.visibilityState==='visible'&&a.locationReady&&!a.checking)await recheck()}
let permission
onMounted(async()=>{window.addEventListener('online',connection);window.addEventListener('offline',connection);document.addEventListener('visibilitychange',resume)
 if(!demo&&navigator.permissions)try{permission=await navigator.permissions.query({name:'geolocation'});permission.onchange=()=>{if(permission.state==='denied'&&a.user){locationError.value='브라우저에서 위치 권한을 허용해 주세요.';locationCode.value='GPS_DENIED';a.clearZone()}}}catch{} })
onUnmounted(()=>{window.removeEventListener('online',connection);window.removeEventListener('offline',connection);document.removeEventListener('visibilitychange',resume);if(permission)permission.onchange=null})
watch(()=>route.fullPath,()=>menu.value=false)
watch(()=>a.locationReady,ready=>{if(ready){locationError.value='';locationCode.value=''}else if(!a.checking&&!locationError.value&&a.user&&!route.path.startsWith('/me')&&!['/location','/login','/signup'].includes(route.path))router.replace('/location')})
watch(()=>a.user,u=>{if(!u){locationError.value='';locationCode.value=''}})
</script>
<template>
  <a class="skip" href="#main">본문 바로가기</a>
  <div class="app-shell" :class="{'has-nav':nav}">
    <header class="mast">
      <RouterLink to="/" class="brand">Moment Seoul</RouterLink>
      <div class="mast-actions">
        <button v-if="a.user&&route.path!='/location'" class="location-trigger" @click="recheck" :disabled="a.checking" :aria-busy="a.checking" aria-label="현재 위치 다시 확인"><span aria-live="polite">{{a.checking?'확인 중':a.locationReady?a.name:'위치 확인'}}</span> <I :n="a.checking?'LoaderCircle':'RefreshCw'" :class="{spin:a.checking}" s="14"/></button>
        <button class="icon-button" aria-label="메뉴" :aria-expanded="menu" :disabled="a.checking" @click="menu=!menu"><I n="Menu" s="21"/></button>
      </div>
      <div class="menu-panel" v-if="menu">
        <small v-if="demo" class="demo-note">시연 데이터 · 가상 GPS</small>
        <RouterLink v-if="a.user" to="/me"><I n="UserRound" s="19"/> MY</RouterLink>
        <button v-if="a.user&&route.path!='/location'" @click="recheck"><I n="LocateFixed" s="19"/> 현재 위치 확인</button>
        <RouterLink v-if="!a.user" to="/login">로그인</RouterLink>
        <RouterLink v-if="!a.user" to="/signup">회원가입</RouterLink>
        <button @click="menu=false"><I n="X" s="19"/> 닫기</button>
      </div>
    </header>
    <div v-if="offline" class="offline" role="status">인터넷 연결이 끊겼어요. {{demo?'시연은 계속 이용할 수 있어요.':'연결을 확인해 주세요.'}}</div>
    <div v-if="a.user&&!a.locationReady&&locationError&&route.path.startsWith('/me')" class="location-error" role="alert">{{locationError}}</div>
    <main id="main" :inert="a.checking">
      <div v-if="a.user&&!a.locationReady&&locationError&&!route.path.startsWith('/me')&&!['/location','/login','/signup'].includes(route.path)" class="state-block tall">
        <span class="state-icon"><I :n="a.checking?'LoaderCircle':'MapPin'" :class="{spin:a.checking}" s="29"/></span>
        <h2>{{a.checking?'현재 위치를 확인하고 있어요':locationTitle}}</h2><p>{{a.checking?'잠시만 기다려 주세요.':locationError}}</p>
        <button class="primary" :disabled="a.checking" @click="recheck">{{a.checking?'확인 중':'위치 다시 확인'}}</button>
      </div>
      <RouterView v-else :key="route.path+':'+(route.path==='/location'||route.path.startsWith('/me')?0:a.visit)"/>
    </main>
    <nav v-if="nav" :inert="a.checking" class="bottom-nav" aria-label="주 메뉴">
      <RouterLink v-for="[path,label,icon] of tabs" :key="path" :to="path" :class="{'is-active':active(path), 'add':path==='/posts/new'}" :aria-label="label" :aria-current="active(path)?'page':undefined">
        <span :class="path==='/posts/new'?'add-circle':'nav-icon'"><I :n="icon" :s="path==='/posts/new'?29:23"/></span><span v-if="path!='/posts/new'">{{label}}</span>
      </RouterLink>
    </nav>
    <div v-if="a.notice" class="toast" role="status">{{a.notice}}</div>
  </div>
</template>


