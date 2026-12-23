<script setup>
import {computed} from 'vue'
const props=defineProps({src:String,busy:Boolean,disabled:Boolean,removable:Boolean,label:{type:String,default:'프로필 사진 추가'}})
const emit=defineEmits(['select','remove'])
const hasPhoto=computed(()=>!!props.src&&props.src!=='/images/default-profile.png')
function choose(e){const file=e.target.files[0];e.target.value='';if(file)emit('select',file)}
</script>

<template>
 <div class="profile-photo-block">
  <label class="profile-photo-control" :class="{disabled:disabled||busy}">
   <span class="photo-circle">
    <img v-if="hasPhoto" :src="src" alt="선택한 프로필 사진"/>
    <I v-else-if="busy" n="LoaderCircle" class="spin" s="28"/>
    <I v-else n="UserRound" s="42"/>
    <span class="photo-camera"><I :n="busy?'LoaderCircle':'Camera'" :class="{spin:busy}" s="18"/></span>
   </span>
   <span class="photo-action" aria-live="polite">{{busy?'확인 중':label}}</span>
   <input class="sr" type="file" aria-label="프로필 사진 선택" accept="image/jpeg,image/png,image/webp" :disabled="disabled||busy" @change="choose"/>
  </label>
  <button v-if="removable&&hasPhoto" type="button" class="photo-remove" :disabled="disabled||busy" @click="emit('remove')">사진 삭제</button>
  <slot/>
 </div>
</template>

<style scoped>
.profile-photo-block{display:flex;flex-direction:column;align-items:center;gap:4px;padding:16px 12px 19px;text-align:center}
.profile-photo-control{display:flex;flex-direction:column;align-items:center;gap:13px;cursor:pointer;position:relative;min-width:150px}
.profile-photo-control.disabled{cursor:default}
.photo-circle{width:112px;height:112px;border:1px solid #e0e2e6;border-radius:50%;position:relative;display:grid;grid-template:100%/100%;place-items:center;background:#f3f4f6;color:#858994}
.photo-circle img{width:100%;height:100%;object-fit:cover;border-radius:50%}
.photo-camera{position:absolute;right:0;bottom:0;transform:translate(2px,2px);background:var(--ink);color:#fff;border:3px solid white;border-radius:50%;width:37px;height:37px;display:grid;place-items:center}
.photo-action{font-size:14px;color:var(--accent);font-weight:750;padding:2px 8px}
.photo-remove{font-size:14px;color:var(--muted);min-height:44px;padding:0 12px;text-decoration:underline;text-underline-offset:3px}
.profile-photo-control:focus-within .photo-circle{outline:2px solid var(--accent);outline-offset:4px}
</style>
