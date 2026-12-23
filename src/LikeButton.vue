<script setup>
import {ref} from 'vue'
import {useApp} from './store'
import {message} from './api'
const props=defineProps({p:{type:Object,required:true},s:{type:[Number,String],default:19}})
const a=useApp(),busy=ref(false)
async function like(){
 if(busy.value)return
 busy.value=true
 try{await a.toggleLike(props.p)}
 catch(e){const text=message(e);if(text)a.toast(text)}
 finally{busy.value=false}
}
</script>

<template><button type="button" aria-label="좋아요" :aria-pressed="!!p.liked" :disabled="busy" :class="{liked:p.liked}" @click="like"><I n="Heart" :s="s"/> {{p.likeCount}}</button></template>
