<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'
defineProps({messages:{type:Array,required:true}})
const emit=defineEmits(['close']),dialog=ref(null)
function dismiss(){dialog.value?.close();emit('close')}
onMounted(()=>dialog.value?.showModal())
onBeforeUnmount(()=>dialog.value?.close())
</script>

<template>
 <dialog ref="dialog" class="modal upload-error-dialog" role="alertdialog" aria-modal="true" aria-labelledby="upload-error-title" aria-describedby="upload-error-message" @cancel.prevent="dismiss">
  <h2 id="upload-error-title">사진 업로드 실패</h2>
  <div id="upload-error-message" class="upload-error-messages"><p v-for="m in messages" :key="m">{{m}}</p></div>
  <button type="button" class="primary" autofocus @click="dismiss">확인</button>
 </dialog>
</template>

<style scoped>
.upload-error-dialog{position:fixed;inset:0;margin:auto;max-width:calc(100vw - 36px);max-height:calc(100dvh - 36px);border:0;color:var(--ink);text-align:center;overflow:auto;box-shadow:0 10px 40px #0002}
.upload-error-dialog::backdrop{background:#1116}
.upload-error-messages{display:grid;gap:8px}
.upload-error-dialog:not([open]){display:none}
</style>
