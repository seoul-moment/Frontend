<script setup>
import {nextTick, ref, watch} from 'vue'
import ImageViewer from './ImageViewer.vue'

const props=defineProps({images:{type:Array,required:true}})
const track=ref(null),photo=ref(0),dragging=ref(false)
let drag=null,dragged=false

const clamp=index=>Math.max(0,Math.min(index,props.images.length-1))
function updatePhoto(){
 const el=track.value
 if(el?.clientWidth)photo.value=clamp(Math.round(el.scrollLeft/el.clientWidth))
}
function goTo(index){
 const el=track.value
 if(!el)return
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 el.scrollTo({left:clamp(index)*el.clientWidth,behavior:reduced?'instant':'smooth'})
}
function onKeydown(e){
 if(e.key==='Enter'){e.preventDefault();open();return}
 const target={ArrowLeft:photo.value-1,ArrowRight:photo.value+1,Home:0,End:props.images.length-1}[e.key]
 if(target===undefined)return
 e.preventDefault()
 goTo(target)
}

// Touch and trackpad scrolling use the browser's native scroll snapping.
// Mouse dragging provides the same gesture on a desktop or emulator.
function onPointerDown(e){
 dragged=false
 if(e.pointerType!=='mouse'||e.button!==0||!track.value)return
 const el=track.value
 drag={id:e.pointerId,x:e.clientX,left:el.scrollLeft,index:clamp(Math.round(el.scrollLeft/el.clientWidth))}
 dragging.value=true
 el.setPointerCapture(e.pointerId)
 e.preventDefault()
}
function onPointerMove(e){
 if(!drag||e.pointerId!==drag.id||!track.value)return
 track.value.scrollLeft=drag.left+drag.x-e.clientX
}
async function finishDrag(e,cancelled=false){
 if(!drag||e.pointerId!==drag.id||!track.value)return
 const el=track.value,start=drag,offset=start.x-e.clientX
 dragged=Math.abs(offset)>5
 const threshold=Math.min(50,el.clientWidth*.15)
 const index=cancelled?start.index:start.index+(Math.abs(offset)>=threshold?Math.sign(offset):0)
 drag=null
 dragging.value=false
 if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId)
 await nextTick()
 goTo(index)
}

// A click opens the full-screen viewer, unless it ends a mouse drag.
// The track captures the mouse, so clicks arrive on the track and not on the photo.
const viewer=ref(null),opened=ref(false)
function open(){opened.value=true}
function onClick(){if(!dragged)open();dragged=false}
async function onClose(index){
 opened.value=false
 await nextTick()
 if(track.value)track.value.scrollTo({left:index*track.value.clientWidth,behavior:'instant'})
}
// Two fingers open the viewer and keep zooming there without lifting.
let pinch=0
const spread=([p,q])=>Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY)
function onTouchStart(e){if(e.touches.length===2)pinch=spread(e.touches)||1}
function onTouchMove(e){
 if(e.touches.length!==2||!pinch)return
 if(e.cancelable)e.preventDefault()
 const [p,q]=e.touches,scale=spread(e.touches)/pinch
 if(!opened.value&&scale>1.05)open()
 viewer.value?.pinch(scale,(p.clientX+q.clientX)/2,(p.clientY+q.clientY)/2)
}
function onTouchEnd(e){if(pinch&&e.touches.length<2){pinch=0;viewer.value?.pinchEnd()}}
watch(()=>props.images,async()=>{
 drag=null
 dragging.value=false
 photo.value=0
 await nextTick()
 if(track.value)track.value.scrollLeft=0
})
</script>

<template>
 <div v-if="images.length" class="image-gallery" @touchstart.passive="onTouchStart" @touchmove="onTouchMove" @touchend="onTouchEnd" @touchcancel="onTouchEnd">
  <div v-if="images.length>1" class="gallery-window">
   <div ref="track" class="gallery-track" :class="{dragging}"
   tabindex="0" role="region" aria-label="게시글 첨부 사진, 좌우로 스와이프하거나 방향키로 이동, 누르거나 엔터 키로 크게 보기"
   @scroll.passive="updatePhoto" @keydown="onKeydown" @click="onClick"
   @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="finishDrag($event)"
   @pointercancel="finishDrag($event,true)" @lostpointercapture="finishDrag($event,true)">
    <div v-for="(url,i) in images" :key="i" class="gallery-slide">
     <img :src="url" :alt="'첨부 사진 '+(i+1)" draggable="false"/>
    </div>
   </div>
   <button v-if="photo>0" type="button" class="gallery-nav prev icon-button" aria-label="이전 사진" @click="goTo(photo-1)"><I n="ChevronLeft"/></button>
   <button v-if="photo<images.length-1" type="button" class="gallery-nav next icon-button" aria-label="다음 사진" @click="goTo(photo+1)"><I n="ChevronRight"/></button>
  </div>
  <button v-else type="button" class="gallery-single" aria-label="사진 크게 보기" @click="open"><img :src="images[0]" alt="첨부 사진" class="gallery-image"/></button>
  <small class="gallery-count" aria-live="polite">{{photo+1}} / {{images.length}}</small>
  <!-- Outside the gallery, so touches in the viewer do not also reach the gallery. -->
  <Teleport to="body"><ImageViewer v-if="opened" ref="viewer" :images="images" :start="photo" @close="onClose"/></Teleport>
 </div>
</template>

<style scoped>
.image-gallery{min-width:0;display:grid;gap:5px;touch-action:pan-x pan-y}
.gallery-single{display:block;width:100%;cursor:zoom-in}
.gallery-image{width:100%;max-height:400px;object-fit:contain;background:#f6f6f7;border-radius:10px}
.gallery-window{position:relative;min-width:0}
.gallery-track{display:flex;width:100%;aspect-ratio:1;max-height:400px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain;border-radius:10px;background:#f6f6f7;cursor:grab;user-select:none;-webkit-user-select:none}
.gallery-track::-webkit-scrollbar{display:none}
.gallery-track:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.gallery-track.dragging{scroll-snap-type:none;cursor:grabbing}
.gallery-slide{flex:0 0 100%;min-width:0;height:100%;scroll-snap-align:start;scroll-snap-stop:always}
.gallery-slide img{width:100%;height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none}
.gallery-nav{position:absolute;top:50%;transform:translateY(-50%);background:#fffce7dc;border-radius:50%;color:#222;z-index:1}
.gallery-nav.prev{left:6px}
.gallery-nav.next{right:6px}
.gallery-count{text-align:center;font-variant-numeric:tabular-nums}
</style>
