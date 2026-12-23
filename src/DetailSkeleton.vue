<script setup>
defineProps({part:{type:String,required:true},withImage:Boolean})
</script>

<template>
 <div v-if="part==='post'" class="page stack detail-post-skeleton animate-pulse" role="status" aria-label="게시글을 불러오고 있어요">
  <div class="placeholder-row" aria-hidden="true">
   <span class="placeholder avatar"/><span class="placeholder author"/><span class="placeholder badge"/><span class="placeholder date"/>
  </div>
  <div class="placeholder-lines" aria-hidden="true">
   <span class="placeholder line"/><span class="placeholder line medium"/><span class="placeholder line short"/>
  </div>
  <span v-if="withImage" class="placeholder photo" aria-hidden="true"/>
  <div class="placeholder-actions" aria-hidden="true"><span class="placeholder action"/><span class="placeholder action"/></div>
 </div>
 <div v-else class="detail-comments-skeleton animate-pulse" role="status" aria-label="댓글을 불러오고 있어요">
  <div v-for="n in 3" :key="n" class="placeholder-comment" aria-hidden="true">
   <div class="placeholder-row"><span class="placeholder avatar small"/><span class="placeholder author"/><span class="placeholder badge"/><span class="placeholder date"/></div>
   <div class="placeholder-lines comment-lines"><span class="placeholder line" :class="n===2?'medium':''"/><span class="placeholder line short"/></div>
  </div>
 </div>
</template>

<style scoped>
/* Tailwind animate-pulse utility; this app does not depend on Tailwind's runtime/build pipeline. */
.animate-pulse{animation:pulse 2s cubic-bezier(0.4,0,0.6,1) infinite}
@keyframes pulse{50%{opacity:0.5}}
@media(prefers-reduced-motion:reduce){.animate-pulse{animation:none}}
.detail-post-skeleton{gap:13px;border-bottom:1px solid var(--line)}
.placeholder{display:block;background:#ececf0;border-radius:7px;flex-shrink:0}
.placeholder-row{display:flex;align-items:center;gap:7px;min-width:0}
.avatar{width:34px;height:34px;border-radius:50%}
.avatar.small{width:28px;height:28px}
.author{width:clamp(42px,18%,72px);height:13px}
.badge{width:31px;height:17px;border-radius:100px}
.date{width:46px;height:11px}
.placeholder-lines{display:grid;gap:10px;padding:4px 0}
.line{height:15px;width:100%}.line.medium{width:89%}.line.short{width:58%}
.photo{width:100%;aspect-ratio:1;max-height:400px;border-radius:10px}
.placeholder-actions{display:flex;align-items:center;gap:20px;min-height:44px}
.action{width:44px;height:19px}
.placeholder-comment{padding:12px 0;border-bottom:1px solid var(--line)}
.placeholder-comment:last-child{border-bottom:none}
.comment-lines{margin-left:35px;padding:7px 0 3px;gap:8px}
.comment-lines .line{height:13px}
</style>
