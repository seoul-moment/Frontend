import {createApp,h} from 'vue'
import {createPinia} from 'pinia'
import {createRouter,createMemoryHistory} from 'vue-router'
import SkeletonTest from './SkeletonTest.vue'
import Post from '../src/Post.vue'
import icons from '../src/icons.json'
import '../src/style.css'

const app=createApp(SkeletonTest)
app.use(createPinia())
const router=createRouter({history:createMemoryHistory(),routes:[{path:'/',redirect:'/posts/100'},{path:'/posts/:id',component:Post}]})
app.use(router)
app.component('I',{props:{n:String,s:{default:20}},setup:p=>()=>h('svg',{width:p.s,height:p.s,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.9','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true},icons[p.n]?.map(([tag,attrs])=>h(tag,attrs)))})
await router.push('/posts/100')
await router.isReady()
app.mount('#app')
