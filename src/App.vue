<template>
  <div class="page">
    <h1>Дерево в Ag Grid</h1>
    <TreeGrid />
  </div>
</template>

<script setup lang="ts">
import TreeGrid from './components/TreeGrid.vue';
</script>

<style scoped>
.page {
  padding: 16px;
}
h1 {
  margin-bottom: 12px;
}
</style>
