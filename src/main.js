import {createApp,h} from 'vue'
import {createPinia} from 'pinia'
import {createRouter,createWebHistory,createWebHashHistory} from 'vue-router'
import App from './App.vue'
import Home from './Home.vue'
import Explore from './Explore.vue'
import Chat from './Chat.vue'
import Post from './Post.vue'
import Editor from './Editor.vue'
import Account from './Account.vue'
import {useApp} from './store'
import icons from './icons.json'
import './style.css'
const app=createApp(App);app.use(createPinia())
app.component('I',{props:{n:String,s:{default:20}},setup:p=>()=>h('svg',{width:p.s,height:p.s,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.9,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true},icons[p.n]?.map(([tag,attrs])=>h(tag,attrs)))})
const store=useApp()
const router=createRouter({history:location.protocol==='file:'?createWebHashHistory():createWebHistory(),routes:[
 {path:'/',component:Home},{path:'/posts',redirect:'/'},{path:'/explore',component:Explore},{path:'/ask',component:Chat},
 {path:'/posts/new',component:Editor},{path:'/posts/:id(\\d+)',component:Post},{path:'/posts/:id(\\d+)/edit',component:Editor},
 ...['login','signup','location','me'].map(page=>({path:'/'+page,component:Account})),{path:'/me/:section',component:Account},{path:'/:any(.*)*',redirect:'/'}],
 // 진행 중인 대화가 있으면 설이 화면은 마지막 질문부터 보여준다.
 scrollBehavior(to,from,saved){return saved||(to.path==='/ask'&&store.messages.length?{el:'.chat-turn:last-child',top:64}:{top:0})}})
router.beforeEach(to=>{
 if(!store.user&&!['/login','/signup'].includes(to.path))return {path:'/login',query:{next:to.fullPath}}
 if(store.user&&['/login','/signup'].includes(to.path))return '/'
 if(store.user&&!store.locationReady&&!to.path.startsWith('/me')&&to.path!='/location')return {path:'/location',query:{next:to.fullPath}}
})
window.addEventListener('auth-ended',()=>{store.logout(false);store.toast('로그인이 만료됐어요. 다시 로그인해 주세요.');router.replace('/login')})
if(location.protocol!=='file:'&&'serviceWorker'in navigator&&import.meta.env.PROD)navigator.serviceWorker.register('/sw.js').catch(()=>{})
store.init().then(async()=>{app.use(router);await router.isReady();app.mount('#app')})
