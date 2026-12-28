<script setup>
const props = defineProps({
  tabs: {
    type: Object,
    required: true
  },
  modelValue: {
    type: Number,
    required: true
  }
});
const tabs = toRef(props, 'tabs')

const emit = defineEmits(['update:modelValue'])

const switchTab = (tabIndex) => {
  console.info('switchTab',tabIndex)
  emit('update:modelValue', tabIndex)
}
</script>


<template lang="pug">
.tabs-wrapper
  .tabs
    .tab(v-for="(tab,tabIndex) in tabs" :key="tabIndex" @click="switchTab(tabIndex)" :class="tabIndex===modelValue && 'active'") {{tab.title}}
  slot
</template>



<style lang="stylus">
.tabs
  margin-top 1rem
  display flex
  .tab
    user-select none
    padding 0.5rem 1rem
    cursor pointer
    font-size var(--type-sm)
    border-bottom 0.2rem solid transparent
    &.active
      border-bottom 0.2rem solid var(--color-main)
</style>
