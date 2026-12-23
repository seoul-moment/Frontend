<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useApp } from './store'
import { demo, message } from './api'
import Account from './Account.vue'
const a=useApp(), route=useRoute(), router=useRouter()
const menu=ref(false), offline=ref(!navigator.onLine)
const menuTrigger=ref(null),drawerPanel=ref(null),drawerClose=ref(null),avatarFailed=ref(false)
const profileSrc=computed(()=>a.user?.profileImageUrl&&a.user.profileImageUrl!=='/images/default-profile.png'&&!avatarFailed.value?a.user.profileImageUrl:null)
let previousOverflow=null
function unlockBackground(){if(previousOverflow!==null){document.body.style.overflow=previousOverflow;previousOverflow=null}}
function drawerKey(e){
 if(e.key==='Escape'){e.preventDefault();menu.value=false;return}
 if(e.key!=='Tab'||!drawerPanel.value)return
 const scope=drawerPanel.value.querySelector('.modal[role="dialog"]')||drawerPanel.value
 const items=[...scope.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]')].filter(el=>el.tabIndex>=0&&el.getClientRects().length)
 if(!items.length)return
 const first=items[0],last=items.at(-1)
 if(!scope.contains(document.activeElement)||(e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();(e.shiftKey?last:first).focus()}
}
watch(menu,async open=>{
 if(open){if(previousOverflow===null)previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden'}
 else unlockBackground()
 await nextTick()
 if(menu.value===open)(open?drawerClose.value:menuTrigger.value)?.focus({preventScroll:true})
})
watch(()=>a.user?.profileImageUrl,()=>avatarFailed.value=false)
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
onUnmounted(()=>{window.removeEventListener('online',connection);window.removeEventListener('offline',connection);document.removeEventListener('visibilitychange',resume);if(permission)permission.onchange=null;unlockBackground()})
watch(()=>route.fullPath,()=>menu.value=false)
watch(()=>a.locationReady,ready=>{if(ready){locationError.value='';locationCode.value=''}else if(!a.checking&&!locationError.value&&a.user&&!route.path.startsWith('/me')&&!['/location','/login','/signup'].includes(route.path))router.replace('/location')})
watch(()=>a.user,u=>{if(!u){menu.value=false;locationError.value='';locationCode.value=''}})
</script>
<template>
  <a class="skip" href="#main" :inert="menu">본문 바로가기</a>
  <div class="app-shell" :class="{'has-nav':nav}">
    <header class="mast" :inert="menu">
      <RouterLink to="/" class="brand">Moment Seoul</RouterLink>
      <div class="mast-actions">
        <button v-if="a.user&&route.path!='/location'" class="location-trigger" @click="recheck" :disabled="a.checking" :aria-busy="a.checking" aria-label="현재 위치 다시 확인"><span aria-live="polite">{{a.checking?'확인 중':a.locationReady?a.name:'위치 확인'}}</span> <I :n="a.checking?'LoaderCircle':'RefreshCw'" :class="{spin:a.checking}" s="14"/></button>
        <button ref="menuTrigger" class="icon-button profile-trigger" :aria-label="a.user?'MY 메뉴':'계정 메뉴'" aria-haspopup="dialog" aria-controls="my-drawer" :aria-expanded="menu" :disabled="a.checking" @click="menu=!menu"><span class="person mast-profile"><img v-if="profileSrc" :src="profileSrc" alt="" @error="avatarFailed=true"/><I v-else n="UserRound" s="20"/></span></button>
      </div>
    </header>
    <div v-if="offline" class="offline" role="status">인터넷 연결이 끊겼어요. {{demo?'시연은 계속 이용할 수 있어요.':'연결을 확인해 주세요.'}}</div>
    <div v-if="a.user&&!a.locationReady&&locationError&&route.path.startsWith('/me')" class="location-error" role="alert">{{locationError}}</div>
    <main id="main" :inert="a.checking||menu">
      <div v-if="a.user&&!a.locationReady&&locationError&&!route.path.startsWith('/me')&&!['/location','/login','/signup'].includes(route.path)" class="state-block tall">
        <span class="state-icon"><I :n="a.checking?'LoaderCircle':'MapPin'" :class="{spin:a.checking}" s="29"/></span>
        <h2>{{a.checking?'현재 위치를 확인하고 있어요':locationTitle}}</h2><p>{{a.checking?'잠시만 기다려 주세요.':locationError}}</p>
        <button class="primary" :disabled="a.checking" @click="recheck">{{a.checking?'확인 중':'위치 다시 확인'}}</button>
      </div>
      <RouterView v-else :key="route.path+':'+(route.path==='/location'||route.path.startsWith('/me')?0:a.visit)"/>
    </main>
    <nav v-if="nav" :inert="a.checking||menu" class="bottom-nav" aria-label="주 메뉴">
      <RouterLink v-for="[path,label,icon] of tabs" :key="path" :to="path" :class="{'is-active':active(path), 'add':path==='/posts/new'}" :aria-label="label" :aria-current="active(path)?'page':undefined">
        <span :class="path==='/posts/new'?'add-circle':'nav-icon'"><I :n="icon" :s="path==='/posts/new'?29:23"/></span><span v-if="path!='/posts/new'">{{label}}</span>
      </RouterLink>
    </nav>
    <Transition name="drawer">
      <div v-if="menu" class="drawer-layer" @click.self="menu=false">
        <aside id="my-drawer" ref="drawerPanel" class="account-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" @keydown="drawerKey">
          <div class="drawer-heading">
            <h1 id="drawer-title">{{a.user?'MY':'계정'}}</h1>
            <button ref="drawerClose" type="button" class="icon-button" aria-label="닫기" @click="menu=false"><I n="X" s="22"/></button>
          </div>
          <Account v-if="a.user" drawer @close="menu=false"/>
          <div v-else class="page stack">
            <RouterLink class="setting" to="/login" @click="menu=false"><I n="LogIn" s="19"/> 로그인 <I class="push" n="ChevronRight" s="17"/></RouterLink>
            <RouterLink class="setting" to="/signup" @click="menu=false"><I n="UserRoundPlus" s="19"/> 회원가입 <I class="push" n="ChevronRight" s="17"/></RouterLink>
          </div>
        </aside>
      </div>
    </Transition>
    <div v-if="a.notice" class="toast" role="status">{{a.notice}}</div>
  </div>
</template>

<style scoped>
.mast-profile{width:32px;height:32px}
.profile-trigger{border-radius:50%}
.drawer-layer{position:fixed;inset:0 auto 0 50%;transform:translateX(-50%);width:min(100%,var(--app-width));z-index:70;background:#17161d66;overflow:hidden}
.account-drawer{position:absolute;inset:0 0 0 auto;width:min(90%,390px);overflow-y:auto;overscroll-behavior:contain;background:#fff;box-shadow:-8px 0 28px #0002;padding-bottom:calc(16px + var(--safe))}
.drawer-heading{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;min-height:calc(var(--header) + env(safe-area-inset-top,0px));padding:env(safe-area-inset-top,0px) 12px 0 18px;background:#fff;border-bottom:1px solid var(--line)}
.drawer-heading h1{font-size:19px}
.account-drawer :deep(.profileline>div){min-width:0;overflow-wrap:anywhere}
.drawer-enter-active,.drawer-leave-active{transition:background-color .23s ease}
.drawer-enter-active .account-drawer,.drawer-leave-active .account-drawer{transition:transform .23s ease}
.drawer-enter-from,.drawer-leave-to{background-color:transparent}
.drawer-enter-from .account-drawer,.drawer-leave-to .account-drawer{transform:translateX(100%)}
@media(prefers-reduced-motion:reduce){.drawer-enter-active,.drawer-leave-active,.drawer-enter-active .account-drawer,.drawer-leave-active .account-drawer{transition-duration:.01ms}}
</style>


