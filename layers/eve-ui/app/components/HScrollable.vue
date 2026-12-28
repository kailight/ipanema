<script setup lang="ts">
import HScrollable from '../utils/HScrollable';

onMounted( () => {
  new HScrollable('.h-scrollable');
})
</script>

<template lang="html">
<div class="h-scrollable">
  <slot></slot>
</div>
</template>

<style lang="css">
.h-scrollable {
  overflow-x: scroll;
  max-width: 100%;
  -ms-overflow-style: none;
  scrollbar-width: none;
}
.h-scrollable::-webkit-scrollbar {
  display: none;
}
</style>
