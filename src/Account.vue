<script setup>
import {ref,reactive,computed,watch,onMounted,onBeforeUnmount} from 'vue'
import {useRoute,useRouter,onBeforeRouteLeave} from 'vue-router'
import {api,demo,message,session,time} from './api'
import {useApp,gps,validateImage} from './store'
import {mockPoint} from './demo/gps'
import PageTitle from './PageTitle.vue'
import MyPosts from './MyPosts.vue'
import UploadError from './UploadError.vue'
import ProfilePhoto from './ProfilePhoto.vue'
const props=defineProps({drawer:Boolean})
const emit=defineEmits(['close'])
const a=useApp(),route=useRoute(),router=useRouter(),busy=ref(false),locationBusy=ref(false),err=ref(''),step=ref(1),done=ref(false),showPassword=ref(false),zone=ref(null),locationCode=ref(''),confirmType=ref(''),coords=ref(null)
const f=reactive({email:'',password:'',confirm:'',nickname:a.user?.nickname||'',birthDate:'',gender:'',register:'',newPassword:''})
const checks=reactive({email:'',nickname:''}),fieldErrors=reactive({email:'',nickname:'',password:'',confirm:''})
const profileErrors=ref([])
const photoBusy=ref(false),signupPhotoUrl=ref(''),signupPhotoFile=ref(null)
let signupPhotoCommitted=false
function removeSignupPhoto(){if(signupPhotoUrl.value.startsWith('blob:'))URL.revokeObjectURL(signupPhotoUrl.value);signupPhotoUrl.value='';signupPhotoFile.value=null}
onBeforeUnmount(()=>{if(!signupPhotoCommitted)removeSignupPhoto()})
if(!props.drawer)onBeforeRouteLeave(()=>!(route.path==='/signup'&&busy.value))
async function selectSignupPhoto(file){
 photoBusy.value=true;let candidate=''
 try{
  validateImage(file);candidate=URL.createObjectURL(file)
  const image=new Image();image.src=candidate
  try{await image.decode()}catch{throw Error('사진 파일을 읽을 수 없어요. 다른 사진을 선택해 주세요.')}
  if(demo){const uploaded=await a.upload(file);URL.revokeObjectURL(candidate);candidate=uploaded}
  removeSignupPhoto();signupPhotoUrl.value=candidate;signupPhotoFile.value=file;candidate=''
 }catch(e){profileErrors.value=[message(e)||'사진을 올리지 못했어요.']}
 finally{if(candidate.startsWith('blob:'))URL.revokeObjectURL(candidate);photoBusy.value=false}
}
async function registerSignupPhoto(){
 let authenticated=false
 try{
  const tokens=await api('/auth/login',{guest:true,method:'POST',body:{email:f.email,password:f.password}})
  session(tokens);authenticated=true
  const url=await a.upload(signupPhotoFile.value)
  if(!url)throw Error('사진을 올리지 못했어요.')
  await api('/members/me/profile-image',{method:'PATCH',body:{profileImageUrl:url}})
 }finally{
  if(authenticated){try{await api('/auth/logout',{method:'POST'})}catch{}finally{session(null)}}
 }
}
const section=computed(()=>props.drawer?'':route.params.section||'')
const title=computed(()=>({zone:'우리 동네 설정',nickname:'닉네임 변경',password:'비밀번호 변경',posts:'내가 쓴 글',profile:'프로필 변경'}[section.value]||'MY'))
const next=computed(()=>typeof route.query.next==='string'&&/^\/(?:posts(?:\/|$)|explore$|ask$|me\/posts$)/.test(route.query.next)?route.query.next:'/')
const dialog=computed(()=>({
 logout:{label:'로그아웃 확인',title:'로그아웃할까요?',text:'이 기기에서 로그인 정보가 지워집니다.',button:'로그아웃',action:leave},
 withdraw:{label:'회원 탈퇴 확인',title:'회원 탈퇴',text:'탈퇴 후에도 작성한 글과 댓글은 남으며 탈퇴한 회원으로 표시돼요.',button:'탈퇴하기',action:withdraw},
 photo:{label:'프로필 사진 삭제 확인',title:'프로필 사진을 삭제할까요?',text:'기본 이미지로 돌아가요.',button:'삭제하기',action:removeProfilePhoto},
 zone:{label:'등록 동네 변경 확인',title:zone.value?.zoneName+'로 변경할까요?',text:'변경하면 30일 동안 다시 바꿀 수 없어요.',button:'변경하기',style:'primary',action:()=>changeRegisteredZone(zone.value.zoneName)},
 nonresident:{label:'등록 동네 변경 확인',title:'서울 비거주로 변경할까요?',text:'모든 동네에서 방문객으로 표시되고, 30일 동안 다시 바꿀 수 없어요.',button:'변경하기',style:'primary',action:()=>changeRegisteredZone(null)},
}[confirmType.value]))
watch(section,()=>{err.value='';confirmType.value=''})
function openSetting(){if(props.drawer)emit('close')}
async function run(fn){if(busy.value)return;busy.value=true;err.value='';try{await fn()}catch(e){err.value=message(e);locationCode.value=e.code||''}finally{busy.value=false}}
function validate(k){
 const v=f[k];const m=k==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)?'이메일 형식을 확인해 주세요.':k==='nickname'&&!/^\S{2,10}$/.test(v)?'공백 없이 2~10자로 입력해 주세요.':k==='password'&&v.length<8?'비밀번호는 8자 이상 입력해 주세요.':k==='confirm'&&v!==f.password?'비밀번호가 일치하지 않아요.':''
 fieldErrors[k]=m;return !m
}
function changed(k){checks[k]='';fieldErrors[k]=''}
async function check(k){
 if(!validate(k))return false
 const v=f[k];const available=demo?!['서울산책','seoul@example.com','중복닉네임'].includes(v)||v===a.user?.nickname:(await api('/members/check-'+k+'?'+k+'='+encodeURIComponent(v),{guest:!a.user})).available
 if(f[k]!==v)return false
 if(!available){fieldErrors[k]='이미 사용 중인 '+(k==='email'?'이메일':'닉네임')+'이에요.';return false}checks[k]=v;return true
}
async function continueSignup(){const valid=['email','password','confirm'].map(validate).every(Boolean);if(!valid)return
 if(checks.email!==f.email&&!(await check('email')))return
 step.value=2;window.scrollTo(0,0)
}
async function signupLocation(){locationBusy.value=true;try{
 f.register='';zone.value=null;coords.value=null
 if(demo)await new Promise(r=>setTimeout(r,450));const c=demo?mockPoint():await gps()
 const z=await a.resolvePoint(c)
 if(!z.inServiceArea)throw Error('서울 밖이에요. 서울 비거주를 직접 선택할 수 있어요.')
 coords.value=c;zone.value=z;f.register='gps'}finally{locationBusy.value=false}
}
async function signup(){
 if(!validate('nickname'))return
 if(!f.birthDate||!f.gender||!f.register)throw Error('프로필과 등록 동네를 확인해 주세요.')
 if(checks.nickname!==f.nickname&&!(await check('nickname')))return
 if(demo){a.demoAccount={memberId:92,email:f.email,nickname:f.nickname,birthDate:f.birthDate,gender:f.gender,zone:f.register==='gps'?zone.value.zoneName:null,profileImageUrl:signupPhotoUrl.value||null};signupPhotoCommitted=!!signupPhotoUrl.value}
 else{
  await api('/members',{guest:true,method:'POST',coords:f.register==='gps'?coords.value:undefined,body:{email:f.email,nickname:f.nickname,password:f.password,birthDate:f.birthDate,gender:f.gender,zoneId:f.register==='gps'?zone.value.zoneId:null}})
  if(signupPhotoFile.value){photoBusy.value=true;try{await registerSignupPhoto()}catch(e){profileErrors.value=[message(e)||'사진을 올리지 못했어요.','가입은 완료됐어요. 로그인 후 MY에서 사진을 다시 등록할 수 있어요.']}finally{removeSignupPhoto();photoBusy.value=false}}
 }
 done.value=true
}
async function login(){await a.login(f.email,f.password);router.replace({path:'/location',query:{next:next.value,...(!demo?{auto:'1'}:{})}})}
async function locate(){locationCode.value='';await a.locate();if(route.path==='/location'&&a.user)await router.replace(next.value)}
onMounted(()=>{
 if(!props.drawer&&!demo&&route.path==='/location'&&route.query.auto==='1'&&a.user)void run(locate)
})
async function leave(){await a.logout();router.replace('/login')}
async function checkRegisteredZone(){locationBusy.value=true;try{
 if(demo)await new Promise(r=>setTimeout(r,450));const c=demo?mockPoint():await gps()
 const z=await a.resolvePoint(c)
 if(!z.inServiceArea)throw Error('서울 내에서 위치를 확인해 주세요.')
 if(z.zoneName===a.user.zone)throw Error('이미 '+z.zoneName+'로 등록되어 있어요.')
 coords.value=c;zone.value=z;confirmType.value='zone'}finally{locationBusy.value=false}
}
async function changeRegisteredZone(name){
 try{if(!demo)await api('/members/me/zone',name?{method:'PATCH',coords:coords.value}:{method:'DELETE'})}
 catch(e){if(e.code==='M_014'&&e.data?.availableAt)throw Error('등록 동네는 '+time(e.data.availableAt,true)+'부터 다시 바꿀 수 있어요.');throw e}
 finally{confirmType.value=''}
 a.user.zone=name;a.toast('등록 동네를 변경했어요.')
}
async function updateNickname(){if(!validate('nickname'))return;if(checks.nickname!==f.nickname&&!(await check('nickname')))return;if(!demo)await api('/members/me/nickname',{method:'PATCH',body:{nickname:f.nickname}});a.user.nickname=f.nickname;if(!demo)a.dropPosts();else for(const d of a.districts)for(const p of d.posts.filter(p=>p.mine))p.authorNickname=f.nickname;a.toast('닉네임을 변경했어요.');router.push('/me')}
async function updatePassword(){if(f.newPassword.length<8||f.newPassword!==f.confirm)throw Error('새 비밀번호와 확인 입력을 확인해 주세요.');if(!demo)await api('/members/me/password',{method:'PATCH',body:{currentPassword:f.password,newPassword:f.newPassword}});await a.logout(false);router.replace('/login');a.toast('비밀번호를 변경했어요. 다시 로그인해 주세요.')}
// 바뀐 프로필 사진을 내 정보와 이미 받아 둔 글 목록에 반영한다.
function applyProfilePhoto(url){
 a.user.profileImageUrl=url
 if(!demo){a.dropPosts();return}
 if(a.demoAccount?.email===a.user.email)a.demoAccount.profileImageUrl=url
 for(const d of a.districts)for(const p of d.posts.filter(p=>p.mine))p.authorProfileImageUrl=url
}
async function profile(file){
 photoBusy.value=true
 try{
  const url=await a.upload(file)
  if(!url)throw Error('사진을 올리지 못했어요.')
  if(!demo)await api('/members/me/profile-image',{method:'PATCH',body:{profileImageUrl:url}})
  applyProfilePhoto(url);a.toast('프로필을 저장했어요.')
 }catch(e){profileErrors.value=[message(e)||'사진을 올리지 못했어요.']}
 finally{photoBusy.value=false}
}
async function removeProfilePhoto(){
 photoBusy.value=true
 try{
  const url=demo?null:(await api('/members/me/profile-image',{method:'PATCH',body:{profileImageUrl:null}})).profileImageUrl
  applyProfilePhoto(url);confirmType.value='';a.toast('기본 이미지로 변경했어요.')
 }finally{photoBusy.value=false}
}
async function withdraw(){if(!f.password)throw Error('비밀번호를 입력해 주세요.');if(!demo)await api('/members/me',{method:'DELETE',body:{password:f.password}});confirmType.value='';await a.logout(false);router.replace('/login');a.toast('탈퇴가 완료됐어요.')}
</script>
<template>
<section v-if="!drawer&&route.path==='/login'" class="auth page">
 <div class="auth-intro"><h1>지금 이 동네의 이야기</h1><p>로그인하고 주변 소식을 확인하세요.</p></div>
 <form class="stack" @submit.prevent="run(login)">
  <label>이메일<input v-model.trim="f.email" placeholder="이메일 주소" autocomplete="email" type="email" required/></label>
  <label>비밀번호<span class="input-wrap"><input v-model="f.password" :type="showPassword?'text':'password'" placeholder="비밀번호 입력" autocomplete="current-password" required/><button class="icon-button" type="button" aria-label="비밀번호 표시 전환" @click="showPassword=!showPassword"><I :n="showPassword?'EyeOff':'Eye'" s="18"/></button></span></label>
  <p v-if="err" class="error" role="alert">{{err}}</p>
  <button class="primary" :disabled="busy||!f.email||!f.password"><I v-if="busy" n="LoaderCircle" class="spin" s="18"/>{{busy?'로그인 중':'로그인'}}</button>
  <p class="auth-foot">처음 오셨나요? <RouterLink class="textbtn" to="/signup">회원가입</RouterLink></p>
  <button v-if="demo" type="button" class="outline" :disabled="busy" @click="f.email='seoul@example.com';f.password='demo-password';run(login)">시연 계정으로 시작</button>
 </form>
</section>
<section v-else-if="!drawer&&route.path==='/signup'">
 <PageTitle title="회원가입" back-to="/login"><small>{{step}} / 2</small></PageTitle>
 <div v-if="done" class="state-block tall"><span class="state-icon"><I n="CircleCheck" s="28"/></span><h2>가입이 완료됐어요</h2><p>로그인하고 동네 소식을 확인해 보세요.</p><RouterLink class="primary" to="/login">로그인하기</RouterLink></div>
 <form v-else class="page stack" :class="{'profile-form':step===2}" @submit.prevent="run(step===1?continueSignup:signup)" novalidate>
  <h2>{{step===1?'계정 정보를 입력하세요':'프로필을 입력하세요'}}</h2>
  <template v-if="step===1">
   <label>이메일<span class="input-wrap"><input type="email" v-model.trim="f.email" @input="changed('email')" placeholder="이메일 주소"/><button type="button" class="field-action" @click="run(()=>check('email'))" :disabled="busy">중복 확인</button></span><small v-if="fieldErrors.email" class="error">{{fieldErrors.email}}</small><small v-else-if="checks.email" class="success">사용할 수 있어요.</small></label>
   <label>비밀번호<span class="input-wrap"><input :type="showPassword?'text':'password'" v-model="f.password" placeholder="8자 이상" @input="changed('password');changed('confirm')"/><button type="button" class="icon-button" aria-label="비밀번호 표시 전환" @click="showPassword=!showPassword"><I :n="showPassword?'EyeOff':'Eye'" s="18"/></button></span><small v-if="fieldErrors.password" class="error">{{fieldErrors.password}}</small></label>
   <label>비밀번호 확인<input type="password" v-model="f.confirm" placeholder="다시 입력해 주세요." @input="changed('confirm')"/><small v-if="fieldErrors.confirm" class="error">{{fieldErrors.confirm}}</small></label>
  </template>
  <template v-else>
   <ProfilePhoto :src="signupPhotoUrl" :label="signupPhotoUrl?'프로필 사진 변경':'프로필 사진 추가'" :busy="photoBusy" :disabled="busy" removable @select="file=>run(()=>selectSignupPhoto(file))" @remove="removeSignupPhoto">
    <small>선택사항 · JPG, PNG, WebP · 최대 10MB</small>
    <small v-if="signupPhotoUrl&&!demo">가입 시 프로필에 등록돼요.</small>
   </ProfilePhoto>
   <div class="profile-fields">
    <div class="profile-field nickname-field"><label for="signup-nickname">닉네임</label><div class="nickname-entry"><div class="nickname-control"><input id="signup-nickname" type="text" v-model.trim="f.nickname" @input="changed('nickname')" placeholder="공백 없이 2~10자" minlength="2" maxlength="10" :disabled="busy"/><button type="button" class="field-action" @click="run(()=>check('nickname'))" :disabled="busy">중복 확인</button></div><small v-if="fieldErrors.nickname" class="error" role="alert">{{fieldErrors.nickname}}</small><small v-else-if="checks.nickname" class="success" role="status">사용할 수 있어요.</small></div></div>
    <label class="profile-field"><span>생년월일</span><input type="date" v-model="f.birthDate" aria-label="생년월일" :disabled="busy" required/></label>
    <label class="profile-field"><span>성별</span><select v-model="f.gender" aria-label="성별" :disabled="busy"><option value="">선택</option><option value="MALE">남성</option><option value="FEMALE">여성</option></select></label>
    <div class="profile-field district-field"><span>우리 동네</span><button type="button" class="district-action" @click="run(signupLocation)" :disabled="busy" :aria-busy="locationBusy"><I :n="locationBusy?'LoaderCircle':'LocateFixed'" :class="{spin:locationBusy}" s="17"/><span>{{locationBusy?'확인 중':zone&&f.register==='gps'?zone.zoneName+' · 위치 확인 완료':'현재 위치 확인'}}</span><I n="ChevronRight" s="16"/></button></div>
    <div class="profile-residence"><label class="check-row"><input type="radio" value="outside" v-model="f.register" :disabled="busy"/>서울 비거주</label><small>등록 동네는 주민과 방문객 구분에 사용해요.</small></div>
   </div>
  </template>
  <p v-if="err" class="error" role="alert">{{err}}</p>
  <div class="form-bottom"><button v-if="step===2" type="button" class="outline" :disabled="busy" @click="step=1">이전</button><button class="primary" :disabled="busy">{{busy?'확인 중':step===1?'다음':'가입하기'}}</button></div>
 </form>
 <UploadError v-if="profileErrors.length" :messages="profileErrors" @close="profileErrors=[]"/>
</section>
<section v-else-if="!drawer&&route.path==='/location'" class="location-page">
 <div class="state-block tall">
  <span class="state-icon"><I :n="busy?'LoaderCircle':locationCode==='GPS_DENIED'?'ShieldCheck':err?'RefreshCw':'MapPin'" :class="{spin:busy}" s="29"/></span>
  <h2>{{busy?'위치를 확인하고 있어요':locationCode==='Z_003'?'서울에서만 이용할 수 있어요':locationCode==='GPS_DENIED'?'위치 권한이 필요해요':err?'현재 위치를 찾지 못했어요':'현재 위치를 확인해 주세요'}}</h2>
  <p>{{busy?(demo?'잠시만 기다려 주세요.':'브라우저에서 위치 권한을 요청하면 허용해 주세요.'):err||'지금 계신 구의 동네 글과 AI 추천을 보여드려요.'}}</p>
  <button class="primary" :disabled="busy" :aria-busy="busy" @click="run(locate)">{{busy?'확인 중':err?'위치 다시 확인':'현재 위치 확인'}}</button>
  <RouterLink class="textbtn" to="/me">MY로 이동</RouterLink>
  <small v-if="demo">시연 좌표로 위치를 확인합니다.</small>
 </div>
</section>
<section v-else-if="a.user">
 <PageTitle v-if="!drawer" :title="title" :back-to="section?'/me':'/'"/>
 <div class="page stack" v-if="!section">
  <div class="profileline row"><span class="person large"><img v-if="a.user.profileImageUrl&&a.user.profileImageUrl!=='/images/default-profile.png'" :src="a.user.profileImageUrl" alt="프로필 사진"/><I v-else n="UserRound" s="25"/></span><div><h2>{{a.user.nickname}}</h2><small>{{a.user.email}}</small></div></div>
  <div class="settings">
   <RouterLink class="setting" to="/me/zone" @click="openSetting"><I n="House" s="19"/> 우리 동네 <small class="push">{{a.user.zone||'서울 비거주'}}</small><I n="ChevronRight" s="17"/></RouterLink>
   <RouterLink class="setting" to="/me/profile" @click="openSetting"><I n="Camera" s="19"/> 프로필 변경 <I class="push" n="ChevronRight" s="17"/></RouterLink>
   <RouterLink class="setting" to="/me/nickname" @click="openSetting"><I n="Pencil" s="19"/> 닉네임 변경 <I class="push" n="ChevronRight" s="17"/></RouterLink>
   <RouterLink class="setting" to="/me/password" @click="openSetting"><I n="ShieldCheck" s="19"/> 비밀번호 변경 <I class="push" n="ChevronRight" s="17"/></RouterLink>
   <RouterLink class="setting" to="/me/posts" @click="openSetting"><I n="FileText" s="19"/> 내가 쓴 글 <I class="push" n="ChevronRight" s="17"/></RouterLink>
   <button class="setting" @click="confirmType='logout'"><I n="LogOut" s="19"/> 로그아웃 <I class="push" n="ChevronRight" s="17"/></button>
  </div>
  <button class="textbtn danger-text" @click="confirmType='withdraw';f.password=''">회원 탈퇴</button>
 </div>
 <div class="page stack" v-else-if="section==='zone'"><small>현재 등록 동네</small><h2>{{a.user.zone||'서울 비거주'}}</h2><p>등록 동네는 주민 여부를 판단할 때 사용해요. 현재 위치한 구로만 바꿀 수 있고, 한 번 바꾸면 30일 동안 다시 바꿀 수 없어요.</p><button class="primary" :disabled="busy" :aria-busy="locationBusy" @click="run(checkRegisteredZone)"><I v-if="locationBusy" n="LoaderCircle" class="spin" s="18"/>{{locationBusy?'확인 중':'GPS로 현재 위치 확인'}}</button><button v-if="a.user.zone" class="outline" :disabled="busy" @click="err='';confirmType='nonresident'">서울 비거주로 변경</button><p v-if="err" class="error" role="alert">{{err}}</p></div>
 <form class="page stack" v-else-if="section==='nickname'" @submit.prevent="run(updateNickname)"><label>새 닉네임<span class="input-wrap"><input v-model.trim="f.nickname" @input="changed('nickname')" minlength="2" maxlength="10" required/><button type="button" class="field-action" @click="run(()=>check('nickname'))">중복 확인</button></span><small v-if="fieldErrors.nickname" class="error">{{fieldErrors.nickname}}</small><small v-else-if="checks.nickname" class="success">사용할 수 있는 닉네임이에요.</small></label><p v-if="err" class="error">{{err}}</p><button class="primary" :disabled="busy">저장하기</button></form>
 <form class="page stack" v-else-if="section==='password'" @submit.prevent="run(updatePassword)"><label>현재 비밀번호<input type="password" v-model="f.password" required/></label><label>새 비밀번호<input type="password" v-model="f.newPassword" minlength="8" required/></label><label>새 비밀번호 확인<input type="password" v-model="f.confirm" required/></label><p v-if="err" class="error">{{err}}</p><small>변경 후 다시 로그인해 주세요.</small><button class="primary" :disabled="busy">비밀번호 변경</button></form>
 <div class="page stack" v-else-if="section==='profile'"><ProfilePhoto :src="a.user.profileImageUrl" label="프로필 사진 변경" :busy="photoBusy" :disabled="busy" removable @select="file=>run(()=>profile(file))" @remove="err='';confirmType='photo'"><small>JPG, PNG, WebP · 최대 10MB</small></ProfilePhoto><UploadError v-if="profileErrors.length" :messages="profileErrors" @close="profileErrors=[]"/></div>
 <MyPosts v-else-if="section==='posts'"/>
 <div v-if="dialog" class="modal-shade" @click.self="confirmType=''"><section class="modal" role="dialog" aria-modal="true" :aria-label="dialog.label"><h2>{{dialog.title}}</h2><p>{{dialog.text}}</p><label v-if="confirmType==='withdraw'">비밀번호 확인<input type="password" v-model="f.password"/></label><p v-if="err" class="error">{{err}}</p><div class="row buttons"><button class="outline" @click="confirmType=''">취소</button><button :class="dialog.style||'danger'" :disabled="busy" @click="run(dialog.action)">{{dialog.button}}</button></div></section></div>
</section>
</template>

<style scoped>
.profile-form{gap:0;padding-top:16px}
.profile-form>h2{font-size:18px}
.profile-form :deep(.profile-photo-block){padding-top:19px;padding-bottom:22px}
.profile-fields{border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.profile-field{display:grid;grid-template-columns:84px minmax(0,1fr);gap:12px;align-items:center;min-height:66px;font-size:15px;font-weight:600;border-bottom:1px solid var(--line)}
.profile-field input,.profile-field select{border:0;border-radius:0;padding:10px 4px;background:white;min-height:48px;font-weight:400;font-size:15px;width:100%;min-width:0}
.nickname-field>label{font-size:15px;font-weight:600}
.nickname-entry{min-width:0;padding:8px 0}
.nickname-control{display:flex;align-items:center;gap:4px;min-width:0}
.nickname-control input{flex:1;min-width:0}
.nickname-control .field-action{flex:none;white-space:nowrap;color:var(--accent);margin:0;padding:8px 3px;min-height:44px;font-size:12px}
.nickname-entry>small{display:block;margin:0 4px 2px;font-size:12px}
.district-action{display:flex;align-items:center;gap:6px;min-height:48px;text-align:left;font-size:14px;font-weight:650;color:var(--accent)}
.district-action span{flex:1;min-width:0;overflow-wrap:anywhere}
.district-action svg:last-child{margin-left:auto;color:var(--muted)}
.profile-residence{padding:7px 0 13px 96px;display:grid;gap:1px}
.profile-residence .check-row{font-size:14px;font-weight:500}
.profile-residence small{font-size:12px;line-height:1.45}
.profile-form .form-bottom{margin-top:22px}
.profile-form>.error{margin-top:12px}
@media(max-width:355px){.profile-field{grid-template-columns:73px minmax(0,1fr);gap:8px}.profile-residence{padding-left:81px}}
</style>



