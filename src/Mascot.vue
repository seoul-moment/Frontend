<script setup>
const files=import.meta.glob('./assets/mascot.*',{eager:true,import:'default'})
const src=Object.values(files)[0]
defineProps({size:{type:Number,default:80}, avatar:Boolean})
</script>
<template><span class="mascot" :class="{avatar}" :style="{width:size+'px',height:size+'px'}"><img v-if="src" :src="src" alt="" /><I v-else n="MessageCircleMore" :s="Math.round(size*.55)"/></span></template>
