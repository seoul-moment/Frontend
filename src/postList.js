import {ref} from 'vue'
import {useApp,isZoneError} from './store'
import {message} from './api'
// Paged post list kept apart from the home feed. Only the latest request may update it.
export function usePostList(path){
 const a=useApp(),posts=ref([]),more=ref(false),busy=ref(false),error=ref('')
 let cursor=null,latest=0
 function reset(){latest++;posts.value=[];cursor=null;more.value=false;busy.value=false;error.value=''}
 async function load(append=false){
  if(append&&busy.value)return
  if(!append)reset()
  const id=++latest,rev=a.visit,active=()=>id===latest&&rev===a.visit
  busy.value=true;error.value=''
  try{
   const base=path(),r=await a.request(base+(append?(base.includes('?')?'&':'?')+'cursor='+cursor:''))
   if(!active())return
   posts.value=Array.from(new Map([...posts.value,...r.posts].map(p=>[p.postId,p])).values());cursor=r.nextCursor;more.value=r.hasNext&&cursor!=null
  }catch(e){if(active()){if(isZoneError(e))a.clearZone();else error.value=message(e)}}
  finally{if(active())busy.value=false}
 }
 return {posts,more,busy,error,load,reset}
}
