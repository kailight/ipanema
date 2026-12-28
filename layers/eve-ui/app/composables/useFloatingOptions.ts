import type { Ref } from 'vue'

/**
 * Positions a dropdown list that lives in a Teleport to the layout root.
 *
 * Plain absolutely positioned dropdowns get clipped as soon as an ancestor
 * has `overflow: hidden` (dialog `.content-wrapper`, table wrappers, ...), and
 * `z-index` cannot rescue them: overflow clipping is applied before stacking,
 * so no z-index value escapes it. Moving to `position: fixed` is not enough
 * either, because `backdrop-filter` on the dialog overlay makes that element
 * the containing block for fixed descendants.
 *
 * Teleporting the layer to #layout takes it out of the clipped subtree, and
 * this composable computes its viewport rect from the trigger.
 */
export default function useFloatingOptions(
  trigger: Ref<HTMLElement | null>,
  open: Ref<boolean>,
  options: { gap?: number; maxHeight?: number } = {}
) {
  const gap = options.gap ?? 4
  const maxHeight = options.maxHeight ?? 240
  const viewportPadding = 8

  const style = ref<Record<string, string>>({})

  const measure = () => {
    if (!import.meta.client) return

    const el = trigger.value
    if (!el) return

    const rect = el.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom - gap - viewportPadding
    const spaceAbove = rect.top - gap - viewportPadding

    // Flip above only when the list clearly does not fit below and there is
    // more room on top, otherwise it would jump for no reason.
    const openUp = spaceBelow < Math.min(maxHeight, 120) && spaceAbove > spaceBelow
    const available = Math.max(72, openUp ? spaceAbove : spaceBelow)

    style.value = {
      left: `${Math.round(rect.left)}px`,
      width: `${Math.round(rect.width)}px`,
      top: openUp ? 'auto' : `${Math.round(rect.bottom + gap)}px`,
      bottom: openUp ? `${Math.round(window.innerHeight - rect.top + gap)}px` : 'auto',
      maxHeight: `${Math.round(Math.min(available, maxHeight))}px`,
    }
  }

  const stopTracking = () => {
    if (!import.meta.client) return
    window.removeEventListener('scroll', measure, true)
    window.removeEventListener('resize', measure)
  }

  const startTracking = () => {
    if (!import.meta.client) return
    window.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
  }

  if (import.meta.client) {
    watch(open, async (value) => {
      if (!value) {
        stopTracking()
        return
      }

      measure()
      startTracking()
      await nextTick()
      measure()
    })

    onUnmounted(stopTracking)
  }

  return {
    style,
    measure,
  }
}
