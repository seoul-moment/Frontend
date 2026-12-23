import {watch} from 'vue'
import {defineStore} from 'pinia'
import {useApp} from './store'
import {usePostList} from './postList'
import {demo} from './api'
// Search results outlive the explore page so that returning to it does not search again.
export const useSearch=defineStore('search',()=>{
 const a=useApp()
 let keyword='',timer
 const list=usePostList(()=>'/posts?size=20&keyword='+encodeURIComponent(keyword))
 function clear(){clearTimeout(timer);keyword='';list.reset()}
 function find(value,{delay=0,force=false}={}){
  const failed=list.error.value&&!list.posts.value.length
  if(value===keyword&&!failed&&!force)return
  clear()
  if(demo||!value)return
  // Wait for typing to pause; show the loading state right away.
  keyword=value;list.busy.value=true;timer=setTimeout(()=>list.load(),delay)
 }
 // Results belong to one district and one login.
 watch(()=>a.visit,clear,{flush:'sync'})
 return {posts:list.posts,more:list.more,busy:list.busy,error:list.error,load:list.load,find,clear}
})
