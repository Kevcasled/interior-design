<script setup>
import TopBar from "./components/TopBar.vue";
import Sidebar from "./components/Sidebar.vue";
import MainScene from "./components/MainScene.vue";
</script>

<template>
  <div class="flex flex-col h-screen overflow-hidden">
    <TopBar />
    <div class="flex flex-1 overflow-hidden">
      <Sidebar />
      <MainScene />
    </div>
  </div>
</template>
