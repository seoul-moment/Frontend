<script setup>
import {useRouter} from 'vue-router'
const router=useRouter()
defineProps({title:String,backTo:String,zone:String})
function back(to){if(to)router.push(to);else if(history.state?.back)router.back();else router.push('/')}
</script>
<template><div class="page-title"><button class="icon-button" aria-label="뒤로 가기" @click="back(backTo)"><I n="ArrowLeft" s="21"/></button><h1>{{title}}</h1><small v-if="zone">{{zone}}</small><slot/></div></template>
