import {defineStore} from 'pinia'
import {api,demo,session,message,time} from './api'
import {mockPoint,demoIndex} from './demo/gps'
import {useSearch} from './search'
let cancel=new AbortController(),serial=0,toastTimer
const pause=(ms=450)=>new Promise(r=>setTimeout(r,ms))
// DOMException codes (timeout) are numbers.
export const isZoneError=e=>String(e.code).startsWith('Z_')
const error=(msg,status,code)=>Object.assign(new Error(msg),{status,code})
export function validateImage(file){
 if(!file.size||file.size>10*1024*1024)throw Error('사진은 한 장에 10MB까지 올릴 수 있어요.')
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('JPG, PNG, WebP 사진을 선택해 주세요.')
}
export function gps(){
 return new Promise((resolve,reject)=>{
  if(!navigator.geolocation)return reject(error('현재 환경에서 위치를 사용할 수 없어요.',0,'GPS_UNAVAILABLE'))
  navigator.geolocation.getCurrentPosition(p=>resolve({latitude:p.coords.latitude,longitude:p.coords.longitude}),e=>reject(error(e.code===1?'브라우저에서 위치 권한을 허용해 주세요.':'현재 위치를 찾지 못했어요.',0,e.code===1?'GPS_DENIED':'GPS_TIMEOUT')),{enableHighAccuracy:true,timeout:11000,maximumAge:0})
 })
}
export const useApp=defineStore('app',{
 state:()=>({user:null,coords:null,zone:null,districts:[],index:-1,posts:[],cursor:null,more:false,busy:false,error:'',notice:'',visit:0,search:'',sort:'recent',checking:false,demoAccount:null,scenario:demo?new URLSearchParams(location.search).get('state')||'':'',asked:'',messages:[],conversationId:null,asking:false,remaining:demo?20:null,brief:null,briefBusy:false,briefError:false,places:null,placesBusy:false,placesError:false,comments:{}}),
 getters:{
  area:s=>s.districts[s.index],name(){return this.zone?.zoneName||'현재 동네'},locationReady(){return !!this.coords&&!!this.zone},
  until(){const p=this.posts.find(p=>p.mine);return demo&&p&&Date.now()-Date.parse(p.createdAt)<86400000?new Date(Date.parse(p.createdAt)+86400000):null},
 },
 actions:{
  async init(){
   if(import.meta.env.MODE==='demo'){
    const data=await import('./demo/data');this.user={...data.me};this.districts=data.districts;this.comments={}
    if(!['gps-denied','gps-timeout','outside','gps-request','gps-loading','login','login-error','signup'].includes(this.scenario))try{await this.confirmDemo(mockPoint())}catch{}
    if(['login','login-error','signup'].includes(this.scenario))this.user=null
   }
  },
  async confirmDemo(c){
   if(!demo)throw Error('시연 전용 기능입니다.');
   const i=demoIndex(c);if(i<0)throw error('서울에서만 이용할 수 있어요.',403,'Z_003')
   this.index=i;this.coords=c;this.zone={zoneId:i+1,zoneName:this.districts[i].name};this.posts=this.districts[i].posts
   if(this.scenario==='empty')this.posts=[]
   if(this.scenario==='feed-error'){this.posts=[];this.error='연결 상태를 확인해 주세요.'}
   if(this.scenario==='append-loading'){this.posts=this.area.posts.slice(0,2);this.more=true}
   if(this.scenario==='feed-loading'){this.posts=[];this.busy=true;const v=this.visit;setTimeout(()=>{if(v===this.visit){this.busy=false;this.posts=this.area.posts}},1500)}
  },
  toast(t){clearTimeout(toastTimer);this.notice=t;toastTimer=setTimeout(()=>this.notice='',3500)},
  resetChat(){serial++;this.asked='';this.messages=[];this.conversationId=null;this.asking=false},
  clearZone(){cancel.abort();cancel=new AbortController();this.visit++;this.resetChat();this.search='';this.sort='recent';this.coords=null;this.zone=null;this.posts=[];this.cursor=null;this.more=false;this.busy=false;this.error='';this.brief=null;this.briefBusy=false;this.briefError=false;this.places=null;this.placesBusy=false;this.placesError=false},
  async resolvePoint(c){
   if(demo){const i=demoIndex(c);return i<0?{inServiceArea:false}:{inServiceArea:true,zoneId:i+1,zoneName:this.districts[i].name}}
   return api('/locations/current',{guest:!this.user,coords:c})
  },
  async locate(){
   const v=this.visit
   try{
    let c
    if(demo){
     await pause()
     if(this.scenario==='gps-denied')throw error('브라우저에서 위치 권한을 허용해 주세요.',0,'GPS_DENIED')
     if(this.scenario==='gps-timeout')throw error('현재 위치를 찾지 못했어요.',0,'GPS_TIMEOUT')
     if(this.scenario==='outside')throw error('서울에서만 이용할 수 있어요.',403,'Z_003')
     c=mockPoint()
    }else c=await gps()
    const zone=await this.resolvePoint(c)
    if(v!==this.visit)throw new DOMException('','AbortError')
    if(!zone.inServiceArea||!zone.zoneId||!zone.zoneName)throw error('서울에서만 이용할 수 있어요.',403,'Z_003')
    const changed=this.zone?.zoneId!==zone.zoneId
    // Invalidate old district data only after an actual district change.
    if(changed)this.clearZone()
    if(demo)await this.confirmDemo(c)
    else{this.coords=c;this.zone=zone}
    return changed
   }catch(e){if(v===this.visit)this.clearZone();throw e}
  },
  async verifyCurrentZone(){
   const old=this.zone?.zoneId,v=this.visit
   try{
    const c=demo?mockPoint():await gps(),z=await this.resolvePoint(c)
    if(v!==this.visit)throw new DOMException('','AbortError')
    if(!z.inServiceArea||z.zoneId!==old)throw error('현재 위치가 달라졌어요. 위치를 다시 확인해 주세요.',403,'Z_003')
    this.coords=c
   }catch(e){if(v===this.visit)this.clearZone();throw e}
  },
  async ask(){
   const question=this.asked.trim()
   if(this.asking||!question)return
   this.asked='';this.messages.push({question,reply:null,tip:'',status:''})
   await this.answer(this.messages.at(-1))
  },
  async retry(){
   const m=this.messages.at(-1)
   if(this.asking||!m?.tip)return
   m.tip='';m.status=''
   await this.answer(m)
  },
  // 실패한 질문은 대화에서 빼고, 답변을 받은 질문은 그대로 둔 채 입력란에 다시 채운다.
  editQuestion(){
   const m=this.messages.at(-1)
   if(this.asking||!m)return
   if(m.tip)this.messages.pop()
   this.asked=m.question
  },
  async answer(m){
   if(!demo)return this.askServer(m)
   if(this.remaining===0||this.scenario==='ai-limit'){this.remaining=0;m.status='429';m.tip='오늘 질문을 모두 사용했어요';return}
   const id=++serial;this.asking=true;await pause(750);if(id!==serial)return;this.asking=false
   if(this.scenario==='ai-error'){this.scenario='';m.status='503';m.tip='답변이 늦어지고 있어요';return}
   this.remaining--
   const result=this.area.questions.find(q=>q.text===m.question)
   m.reply=this.scenario==='ai-no-evidence'||!result?{title:'추천할 만한 글이 없어요',detail:'최근 '+this.name+' 글에서 질문에 맞는 근거를 찾지 못했어요. 다른 질문을 해보세요.',ids:[]}:result
   if(this.scenario==='ai-removed')m.reply={...m.reply,ids:[-1]}
  },
  async askServer(m){
   const id=++serial;this.asking=true
   try{
    const r=await this.request('/ai/questions',{method:'POST',body:{question:m.question,...(this.conversationId&&{conversationId:this.conversationId})}})
    if(id!==serial)return
    m.reply={title:r.title,detail:r.description,posts:r.posts};this.remaining=r.remainingCount;this.conversationId=r.conversationId||null
   }catch(e){
    // A district change or logout has already cleared this conversation.
    if(id!==serial)return
    if(isZoneError(e)){this.clearZone();this.toast(message(e));return}
    m.status=String(e.status||'')
    if(e.status===429){this.remaining=0;m.tip='오늘 질문을 모두 사용했어요'}
    else if(e.status===503)m.tip='지금은 답변을 만들 수 없어요'
    else if(e.name==='TimeoutError')m.tip='답변이 늦어지고 있어요'
    else m.tip=message(e)||'답변을 받지 못했어요'
   }finally{if(id===serial)this.asking=false}
  },
  async login(email,password){
   if(demo){await pause();if(this.scenario==='login-error'||password==='wrongpass'){this.scenario='';throw error('이메일 또는 비밀번호를 확인해 주세요.',401)}const data=await import('./demo/data');this.user=this.demoAccount?.email===email?{...this.demoAccount}:{...data.me,email:email||data.me.email};this.districts=data.districts;return}
   const t=await api('/auth/login',{guest:true,method:'POST',body:{email,password}});session(t)
   try{this.user=await api('/members/me')}catch(e){session(null);throw e}
  },
  async logout(remote=true){try{if(remote&&!demo)await api('/auth/logout',{method:'POST'})}catch{this.toast('서버 로그아웃을 확인하지 못했어요.')}finally{session(null);this.clearZone();if(!demo)this.remaining=null;this.notice='';this.user=null}},
  request(path,opts={}){return api(path,{...opts,coords:this.coords,signal:cancel.signal})},
  async feed(append=false){
   if(this.busy||!this.locationReady)return
   const rev=this.visit;this.busy=true
   if(demo){if(this.scenario==='empty'){this.busy=false;return}if(this.scenario==='feed-error'&&this.error){this.scenario='';this.error=''}await pause(append?950:350);if(rev===this.visit){this.posts=this.area.posts;this.more=false;this.busy=false}return}
   this.error=''
   try{const r=await this.request('/posts?size=20'+(append?'&cursor='+this.cursor:''));if(rev!==this.visit)return
    this.posts=Array.from(new Map([...(append?this.posts:[]),...r.posts].map(p=>[p.postId,p])).values());this.cursor=r.nextCursor;this.more=r.hasNext&&this.cursor!=null
   }catch(e){if(rev===this.visit){if(isZoneError(e))this.clearZone();this.error=message(e)}}finally{if(rev===this.visit)this.busy=false}
  },
  async loadBrief(){
   if(demo||this.briefBusy||!this.locationReady)return
   const rev=this.visit;this.briefBusy=true;this.briefError=false
   try{const r=await this.request('/ai/briefing');if(rev===this.visit)this.brief=r}
   catch(e){if(rev===this.visit){if(isZoneError(e))this.clearZone();else this.briefError=true}}
   finally{if(rev===this.visit)this.briefBusy=false}
  },
  async loadPlaces(){
   if(demo||this.placesBusy||!this.locationReady)return
   const rev=this.visit;this.placesBusy=true;this.placesError=false
   try{const r=await this.request('/ai/popular-places');if(rev===this.visit)this.places=r.places}
   catch(e){if(rev===this.visit){if(isZoneError(e))this.clearZone();else this.placesError=true}}
   finally{if(rev===this.visit)this.placesBusy=false}
  },
  async post(id){if(!demo)return this.request('/posts/'+id);const p=this.posts.find(p=>p.postId===Number(id));if(!p)throw error('게시글을 찾을 수 없어요.',404);return p},
  async availability(){return demo?{available:!this.until&&this.scenario!=='post-limit',availableAt:this.until||new Date(Date.now()+86400000)}:this.request('/posts/availability')},
  async upload(file){validateImage(file);if(demo){await pause(350);if(this.scenario==='upload-error'){this.scenario='';throw error('사진을 올리지 못했어요.',502)}return URL.createObjectURL(file)}const form=new FormData();form.append('file',file);return (await api('/images',{method:'POST',body:form})).imageUrl},
  async savePost(id,content,imageUrls){
   await this.verifyCurrentZone()
   if(!demo){const result=await this.request(id?'/posts/'+id:'/posts',{method:id?'PATCH':'POST',body:{content,imageUrls}});this.dropPosts();return id||result.postId}
   if(!id&&this.until)throw Error(time(this.until,true)+'부터 다시 쓸 수 있어요.')
   await pause(350)
   const p=id?await this.post(id):{postId:Date.now(),zoneName:this.name,createdAt:new Date().toISOString(),authorNickname:this.user.nickname,authorProfileImageUrl:this.user.profileImageUrl,residentType:this.user.zone===this.name?'RESIDENT':'VISITOR',mine:true,commentCount:0,likeCount:0,topic:'일상'}
   Object.assign(p,{content,imageUrls,imageCount:imageUrls.length,thumbnailUrl:imageUrls[0],edited:!!id})
   if(!id){this.area.posts.unshift(p);this.posts=this.area.posts}
   return p.postId
  },
  async remove(id){if(!demo){await this.request('/posts/'+id,{method:'DELETE'});this.dropPosts();return}const ix=this.area.posts.findIndex(p=>p.postId===Number(id));if(ix>=0)this.area.posts.splice(ix,1);this.posts=this.area.posts},
  // Loaded posts are out of date; the feed and the search load again on the next visit.
  dropPosts(){this.posts=[];useSearch().clear()},
  // Keep the feed and the search results in step with the detail page.
  syncPost(p){for(const item of [...this.posts,...useSearch().posts])if(item.postId===p.postId)Object.assign(item,{liked:p.liked,likeCount:p.likeCount,commentCount:p.commentCount})},
  async fetchComments(p){
   const {comments}=await this.request('/posts/'+p.postId+'/comments')
   const list=comments.flatMap(c=>[c,...c.replies]).map(c=>({id:c.commentId,parent:c.parentCommentId,nickname:c.authorNickname,image:c.authorProfileImageUrl,residentType:c.residentType,content:c.content,mine:c.mine,edited:c.edited,at:time(c.createdAt,true)}))
   p.commentCount=list.length;this.syncPost(p)
   return list
  },
  listComments(p){if(!this.comments[p.postId])this.comments[p.postId]=demo&&p.postId===100?[{id:1,nickname:'소소한끼',content:'창가 자리에 콘센트도 있나요?',residentType:'VISITOR',at:'15:14',mine:false},{id:2,parent:1,nickname:'산책자',content:'안쪽 두 자리에 있어요.',residentType:'RESIDENT',at:'15:16',mine:false}]:[];return this.comments[p.postId]},
  async addComment(p,content,parent){if(!demo){await this.request('/posts/'+p.postId+'/comments',{method:'POST',body:{content,parentCommentId:parent||null}});return}const list=this.listComments(p),target=list.find(c=>c.id===parent);list.push({id:Date.now(),parent:target?.parent||parent,nickname:this.user.nickname,content,residentType:this.name===this.user.zone?'RESIDENT':'VISITOR',at:time(new Date()),mine:true});p.commentCount=(p.commentCount||0)+1},
  async editComment(c,content){if(!demo)await this.request('/comments/'+c.id,{method:'PATCH',body:{content}});Object.assign(c,{content,edited:true})},
  async deleteComment(p,c){if(!demo){await this.request('/comments/'+c.id,{method:'DELETE'});return}const list=this.listComments(p);if(list.some(x=>x.parent===c.id))Object.assign(c,{deleted:true,content:'삭제된 댓글입니다.'});else list.splice(list.indexOf(c),1);p.commentCount=Math.max(0,(p.commentCount||0)-1)},
  async toggleLike(p){if(!demo){const r=await this.request('/posts/'+p.postId+'/likes',{method:'POST'});Object.assign(p,{liked:r.liked,likeCount:r.likeCount});this.syncPost(p);return}p.liked=!p.liked;p.likeCount+=p.liked?1:-1},
 }
})






