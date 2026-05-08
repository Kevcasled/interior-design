<template>
  <div class="relative flex z-[100]">
    <!-- Botón toggle -->
    <button
      class="absolute top-1/2 -translate-y-1/2 w-[22px] h-[60px] bg-white border border-[#e8e4de] border-l-0 rounded-r-[10px] flex items-center justify-center cursor-pointer text-[#7a7a8a] transition-all duration-[250ms] z-[101] shadow-[2px_0_8px_rgba(0,0,0,0.06)] hover:bg-[#f5f2ee] hover:text-[#1a1a2e]"
      :class="isOpen ? 'left-[280px]' : 'left-0'"
      @click="isOpen = !isOpen"
    >
      <ChevronRight :size="16" class="transition-transform duration-300" :class="{ 'rotate-180': isOpen }" />
    </button>

    <!-- Panel sidebar -->
    <div
      class="w-[280px] bg-white border-r border-[#e8e4de] text-[#1a1a2e] px-4 py-5 overflow-y-auto transition-transform duration-300 shadow-[4px_0_20px_rgba(0,0,0,0.06)]"
      :class="isOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="mb-5 pb-[0.9rem] border-b border-[#ede9e3]">
        <h3 class="m-0 text-[0.8rem] font-bold text-[#9a9aaa] tracking-[0.08em] uppercase">Muebles disponibles</h3>
      </div>

      <div class="grid grid-cols-2 gap-[0.7rem]">
        <div
          v-for="item in furnitureItems"
          :key="item.id"
          class="bg-[#faf8f5] border border-[#ede9e3] rounded-[14px] p-[0.7rem] cursor-grab transition-all duration-200 flex flex-col items-center gap-2 shadow-[0_1px_4px_rgba(0,0,0,0.04)] hover:bg-white hover:border-[#d4cfc8] hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(0,0,0,0.1)] active:cursor-grabbing active:translate-y-0"
          draggable="true"
          @dragstart="onDragStart($event, item)"
          @dragend="onDragEnd"
          @click="onCardClick(item)"
        >
          <div class="w-full aspect-square rounded-[10px] overflow-hidden bg-[#f0ede8]">
            <FurniturePreview :item="item" />
          </div>
          <span class="text-[0.78rem] font-semibold text-center text-[#3a3a4a] tracking-[-0.1px]">{{ item.name }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import FurniturePreview from './FurniturePreview.vue'
import { ChevronRight } from 'lucide-vue-next'
import { usePlacement } from '../composables/usePlacement'

const { requestPlacement } = usePlacement()
let _isDragging = false

const isOpen = ref(false)
const furnitureItems = ref([
  // Con modelo GLB real
  { id: 1, name: 'Sofá',        type: 'sofa',  color: 0x8B4513 },
  { id: 2, name: 'Silla Gamer', type: 'chair', color: 0xFF0000 },
  { id: 3, name: 'Mesa',        type: 'table', color: 0xA0522D },
  { id: 4, name: 'Cama',        type: 'bed',   color: 0x4A4A4A },
  { id: 5, name: 'Estantería',  type: 'shelf', color: 0x8B7355 },
  { id: 6, name: 'TV',          type: 'tv',    color: 0x2C2C2C },
  { id: 7, name: 'Planta',      type: 'plant', color: 0x228B22 },
  { id: 8, name: 'Lámpara',     type: 'lamp',  color: 0xFFD700 }
])

const onDragStart = (event, item) => {
  _isDragging = true
  event.dataTransfer.effectAllowed = 'copy'
  event.dataTransfer.setData('furniture', JSON.stringify(item))
}

const onDragEnd = () => {
  setTimeout(() => { _isDragging = false }, 50)
}

const onCardClick = (item) => {
  if (_isDragging) return
  requestPlacement(item)
}
</script>

