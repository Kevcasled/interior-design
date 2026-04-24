<template>
  <div class="flex items-center justify-between px-6 h-14 bg-white border-b border-[#e8e4de] shadow-[0_1px_4px_rgba(0,0,0,0.06)] z-[200]">
    <div class="flex items-center gap-2.5">
      <div class="w-[34px] h-[34px] bg-[#1a1a2e] rounded-[9px] flex items-center justify-center text-white shrink-0">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
      </div>
      <span class="text-[0.95rem] font-semibold text-[#1a1a2e] tracking-[-0.3px]">Diseñador de Interiores</span>
    </div>
    <button
      @click="clearAll"
      class="w-9 h-9 rounded-[10px] flex items-center justify-center cursor-pointer bg-red-500 text-white border-none transition-all duration-150 hover:-translate-y-px hover:bg-red-600 hover:shadow-md"
      title="Limpiar escena"
    >
      <Trash2 :size="17" />
    </button>
  </div>
</template>

<script setup>
import { Trash2 } from 'lucide-vue-next'
const clearAll = () => window.location.reload()
</script>
