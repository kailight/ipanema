<script setup>
const props = defineProps({
  modelValue : {
    type: Array,
    required: true,
    default: []
  },
  options: {
    type: Array,
    required: true
  }
});
const modelValue = toRef(props, 'modelValue')

const emit = defineEmits({
  change() {
    return true
  }
})

const update = (e) => {
  const val = e.target.value
  if (e.target.checked) {
    // console.info(val)
    modelValue.value.push(val)
  } else {
    const index = modelValue.value.findIndex( (mv) => {
      return mv === val
    })
    modelValue.value.splice(index,1)
  }
  emit('change')
}

const isChecked = (optionValue) => {
  return modelValue.value.includes(optionValue)
}

</script>

<template lang="pug">
.checkboxes
  label.checkbox(v-for="option in options")
    input(type="checkbox" @change="update" :value="option.value" :checked="isChecked(option.value)")
    | {{option.label}}
</template>

<style lang="stylus" scoped>
.checkboxes
  display block
input
  margin-right 0.5rem
  cursor pointer
  accent-color var(--color-accent)
label
  width 100%
  user-select none
  font-size var(--type-sm)
  display inline-block
  padding-right 1rem
  cursor pointer
</style>
