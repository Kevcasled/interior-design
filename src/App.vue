<script setup>
import { ref } from 'vue'
import TopBar from "./components/TopBar.vue";
import Sidebar from "./components/Sidebar.vue";
import MainScene from "./components/MainScene.vue";

const mainSceneRef = ref(null)
</script>

<template>
  <div class="flex flex-col h-screen overflow-hidden">
    <TopBar />
    <div class="flex flex-1 overflow-hidden">
      <Sidebar @place-furniture="mainSceneRef?.enterPlacementMode($event)" />
      <MainScene ref="mainSceneRef" />
    </div>
  </div>
</template>
