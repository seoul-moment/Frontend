<script setup>
import {onBeforeUnmount,onMounted,reactive,ref} from 'vue'
const props=defineProps({images:{type:Array,required:true},start:{type:Number,default:0}})
const emit=defineEmits(['close'])
const MAX=4
const dialog=ref(null),stage=ref(null),photo=ref(null),index=ref(props.start),moving=ref(false)
const view=reactive({scale:1,x:0,y:0})
const pointers=new Map()
let base=null,lastTap=null,previousOverflow='',closing=false

const clamp=(value,min,max)=>Math.max(min,Math.min(value,max))
function reset(){Object.assign(view,{scale:1,x:0,y:0})}
function go(next){if(next>=0&&next<props.images.length){index.value=next;reset()}}
// Keep the zoomed photo from being dragged off the screen.
function limit(){
 const box=stage.value,img=photo.value
 if(!box||!img?.naturalWidth)return
 const fit=Math.min(box.clientWidth/img.naturalWidth,box.clientHeight/img.naturalHeight)*view.scale
 const maxX=Math.max(0,(img.naturalWidth*fit-box.clientWidth)/2),maxY=Math.max(0,(img.naturalHeight*fit-box.clientHeight)/2)
 view.x=clamp(view.x,-maxX,maxX);view.y=clamp(view.y,-maxY,maxY)
}
const fromCenter=(x,y)=>{const box=stage.value.getBoundingClientRect();return {x:x-box.left-box.width/2,y:y-box.top-box.height/2}}
// Zoom so that the spot under `from` ends up under `to`.
function zoom(scale,from,to=from,origin={...view}){
 scale=clamp(scale,1,MAX)
 view.x=to.x-(from.x-origin.x)*scale/origin.scale
 view.y=to.y-(from.y-origin.y)*scale/origin.scale
 view.scale=scale;limit()
}
// The gallery passes on a pinch that began before this viewer opened.
function pinch(scale,x,y){if(!stage.value)return;moving.value=true;const point=fromCenter(x,y);zoom(scale,point,point,{scale:1,x:0,y:0})}
function pinchEnd(){moving.value=false;if(view.scale<1.05)reset()}
defineExpose({pinch,pinchEnd})

function begin(swipe){
 const [p,q]=[...pointers.values()]
 if(!p){base=null;return}
 const point=q?{x:(p.x+q.x)/2,y:(p.y+q.y)/2}:p
 base={point:fromCenter(point.x,point.y),distance:q?Math.hypot(p.x-q.x,p.y-q.y)||1:0,view:{...view},swipe:swipe&&!q}
}
// The stage cancels touchstart: otherwise the browser treats a swipe as a fling and ignores button taps right after it.
function down(e){
 if(e.pointerType==='mouse'&&e.button!==0||pointers.size>1)return
 stage.value.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});moving.value=true
 begin(pointers.size===1)
}
function move(e){
 if(!pointers.has(e.pointerId)||!base)return
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 const [p,q]=[...pointers.values()]
 if(q){zoom(base.view.scale*Math.hypot(p.x-q.x,p.y-q.y)/base.distance,base.point,fromCenter((p.x+q.x)/2,(p.y+q.y)/2),base.view);return}
 const point=fromCenter(p.x,p.y),dx=point.x-base.point.x,dy=point.y-base.point.y
 if(view.scale>1){view.x=base.view.x+dx;view.y=base.view.y+dy;limit()}
 else if(base.swipe&&props.images.length>1)view.x=dx
}
function up(e){
 if(!pointers.has(e.pointerId))return
 pointers.delete(e.pointerId)
 if(pointers.size){begin(false);return}
 const start=base;base=null;moving.value=false
 if(view.scale<1.05){
  view.scale=1
  const point=fromCenter(e.clientX,e.clientY),dx=point.x-start.point.x,dy=point.y-start.point.y
  view.x=0;view.y=0
  if(start.swipe&&e.type==='pointerup'&&Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)){lastTap=null;go(index.value-Math.sign(dx));return}
 }
 if(e.type==='pointerup'&&start.swipe)tap(e,start)
}
function tap(e,start){
 const point=fromCenter(e.clientX,e.clientY)
 if(Math.hypot(point.x-start.point.x,point.y-start.point.y)>8){lastTap=null;return}
 if(lastTap&&e.timeStamp-lastTap.time<300&&Math.hypot(point.x-lastTap.x,point.y-lastTap.y)<30){lastTap=null;view.scale>1?reset():zoom(2.5,point);return}
 lastTap={...point,time:e.timeStamp}
}
function wheel(e){zoom(view.scale*Math.exp(-e.deltaY*.002),fromCenter(e.clientX,e.clientY))}
function key(e){
 const step={ArrowLeft:-1,ArrowRight:1}[e.key]
 if(step){e.preventDefault();go(index.value+step)}
}

// Opening adds a history entry, so the back button closes the viewer and keeps the post.
function close(){if(closing)return;closing=true;history.back()}
function closed(){emit('close',index.value)}
onMounted(()=>{
 history.pushState({...history.state,photo:true},'')
 window.addEventListener('popstate',closed);window.addEventListener('resize',limit)
 // A button that disappears on the first or last photo drops the focus, so listen on the window.
 window.addEventListener('keydown',key)
 previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden'
 dialog.value.showModal()
})
onBeforeUnmount(()=>{
 window.removeEventListener('popstate',closed);window.removeEventListener('resize',limit);window.removeEventListener('keydown',key)
 document.body.style.overflow=previousOverflow
 closing=true;dialog.value?.close()
})
</script>

<template>
 <dialog ref="dialog" class="image-viewer" aria-label="사진 크게 보기" @cancel.prevent="close" @close="close">
  <div ref="stage" class="viewer-stage" :class="{zoomed:view.scale>1}" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @wheel.prevent="wheel" @touchstart.prevent>
   <img ref="photo" :key="index" :src="images[index]" :alt="'첨부 사진 '+(index+1)" draggable="false" :class="{moving}" :style="{transform:`translate(${view.x}px,${view.y}px) scale(${view.scale})`}"/>
  </div>
  <button type="button" class="viewer-button close icon-button" aria-label="닫기" autofocus @click="close"><I n="X" s="24"/></button>
  <template v-if="images.length>1">
   <button v-if="index>0" type="button" class="viewer-button prev icon-button" aria-label="이전 사진" @click="go(index-1)"><I n="ChevronLeft"/></button>
   <button v-if="index<images.length-1" type="button" class="viewer-button next icon-button" aria-label="다음 사진" @click="go(index+1)"><I n="ChevronRight"/></button>
   <span class="viewer-count" aria-live="polite">{{index+1}} / {{images.length}}</span>
  </template>
 </dialog>
</template>

<style scoped>
.image-viewer{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#000;color:#fff;overflow:hidden}
.image-viewer::backdrop{background:#000}
.viewer-stage{width:100%;height:100%;overflow:hidden;touch-action:none;cursor:zoom-in;user-select:none;-webkit-user-select:none}
.viewer-stage.zoomed{cursor:grab}
.viewer-stage img{width:100%;height:100%;object-fit:contain;transition:transform .2s ease;-webkit-user-drag:none;-webkit-touch-callout:none}
.viewer-stage img.moving{transition:none}
.viewer-button{position:absolute;width:44px;height:44px;display:grid;place-items:center;border-radius:50%;background:#0009;color:#fff}
.viewer-button:focus-visible{outline-color:#fff}
.viewer-button.close{top:calc(10px + env(safe-area-inset-top,0px));right:10px}
.viewer-button.prev{left:10px;top:calc(50% - 22px)}
.viewer-button.next{right:10px;top:calc(50% - 22px)}
.viewer-count{position:absolute;left:50%;bottom:calc(18px + var(--safe));transform:translateX(-50%);padding:3px 11px;border-radius:100px;background:#0009;font-size:13px;font-variant-numeric:tabular-nums}
@media(prefers-reduced-motion:reduce){.viewer-stage img{transition:none}}
</style>
