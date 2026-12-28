<script lang="ts" setup>
const props = defineProps({
  title: {
    type: String,
    required: false
  },
  bodyStyle: {
    type: Object,
    required: false,
  },
  cancelLabel: {
    type: String,
    default: 'Cancel'
  },
  confirmLabel: {
    type: String,
    default: 'Confirm'
  }
});

const emit = defineEmits({
  close() {
    return true
  },
  cancel() {
    return true
  },
  confirm() {
    return true
  }
})

const bodyStyle   = toRef(props, 'bodyStyle')
const title       = toRef(props, 'title')

const cancel = () => {
  document.removeEventListener('keyup', escapeKeyListener)
  // document.body.style.overflowY = 'auto'
  emit('cancel')
  emit('close')
}

const confirm = () => {
  emit('confirm')
}

const scroll = () => {
  console.info('scrolling overlay')
}

let escapeKeyListener:any

onMounted(() => {
  //  document.body.style.overflowY = 'hidden'
  escapeKeyListener = document.addEventListener('keyup', (e) => {
    e.stopPropagation()
    if (e.code === "Escape") {
      console.info('e.currentTarget',e.currentTarget)
      cancel()
      return
    }
  })
})

onUnmounted(() => {
  //  document.body.style.overflowY = 'auto'
  //  document.body.style.overflowX = 'hidden'
  document.removeEventListener('keyup', escapeKeyListener)
  // document.getElementById('subwoofer')?.style = 'display: none'
})

const overlay = ref(null)
const breakpoint = useBreakpoint()

defineOptions({
  inheritAttrs: false
})

const closePrepared = ref(false)

const prepareClose = () => {
  closePrepared.value = true
  setTimeout(() => {
    closePrepared.value = false
  }, 500)
}

const close = () => {
  if (!closePrepared.value) return

  document.removeEventListener('keyup', escapeKeyListener)
  emit('cancel')
  emit('close')
}
</script>


<template lang="pug">
Teleport(to="#layout")
  #dialog-overlay(:class="breakpoint" @mousedown.self="prepareClose" @mouseup.self="close" ref="overlay")
    .content-wrapper(:style="bodyStyle" v-bind="$attrs")
      .close-wrapper(@click="emit('close')")
        Icon.icon.close(name="mdi:close-thick")  
      .title(v-if="title") {{title}}
      .content
        slot
      .footer(v-if="!$slots.footer")
        EButton( type="cancel" @click="cancel()") {{cancelLabel}}
        EButton( type="primary" @click="confirm()") {{confirmLabel}}
      .footer(v-if="$slots.footer")
        slot(name="footer")
</template>



<style lang="stylus" scoped>
#dialog-overlay
  position fixed
  top 0
  left 0
  z-index 999
  background-color var(--dialog-overlay)
  backdrop-filter blur(2px)
  -webkit-backdrop-filter blur(2px)
  width 100%
  height 100vh
  display flex
  justify-content center
  align-items center
  .content-wrapper
    background var(--dialog-background)
    min-width 50vw
    max-width 90vw
    width auto
    min-height 20vh
    height auto
    border-radius var(--dialog-radius)
    border 0.3rem solid var(--dialog-border)
    overflow hidden
    display flex
    flex-direction column
    justify-content space-between
    align-items stretch
    position relative
  .close-wrapper
    position absolute
    top 1rem
    right 1rem
    color var(--dialog-text)
    font-size var(--type-xl)
    z-index 1000
    cursor pointer
  .content
    flex-grow 1
    max-height 100%
    overflow-y visible
    height auto
    padding 1rem 1.5rem
    color var(--dialog-text)
  .title
    padding-left 1.5rem
    padding-top 1.5rem
    padding-bottom 1rem
    font-weight 500
    font-size var(--type-2xl)
    flex-grow 0
    color var(--dialog-title)
  .footer
    padding-top 1rem
    padding-bottom 1rem
    padding-right 2rem
    padding-left 2rem
    display flex
    flex-direction row
    justify-content space-between
    flex-grow 0
    // &:deep(button)
    //  margin-left 1rem


#dialog-overlay.mobile
  // width 100vw
  width 100%
  .content-wrapper
    width 90vw
  .content
    padding 0.5rem 0.8rem
  .footer
    padding 1rem
  .close-wrapper
    top 0.6rem
    right 0.6rem
    font-size var(--type-lg)  
  .inputs-wrapper
    gap 0.5rem
</style>
