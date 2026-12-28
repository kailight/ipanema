import Sortable from 'sortablejs'
import { isReadonly } from 'vue'

interface SortableItem {
  weight?: number
}

const defaultCallback = (items: unknown[]) => {
  console.info('useEveSortables(): callback is not set', items)
}

/**
 * Drag-to-reorder for a grid/list bound to an array.
 *
 * After the drop, the array is reordered and every item gets `weight = index + 1`
 * so the order survives a reload when the caller persists those weights. The
 * callback receives the reordered array.
 */
export default function useEveSortables<T extends SortableItem>(
  el: Ref<HTMLElement | null>,
  items: Ref<T[]>,
  updateCallback: (items: T[]) => void = defaultCallback,
  onSortState?: (sorting: boolean) => void,
) {
  if (!el.value) return false

  Sortable.create(el.value, {
    animation: 150,
    onStart: () => onSortState?.(true),
    onEnd: (e) => {
      const oldIndex = e.oldIndex
      const newIndex = e.newIndex

      if (oldIndex === undefined || newIndex === undefined || oldIndex === newIndex) {
        onSortState?.(false)
        return
      }

      const next = [...items.value]
      const [moved] = next.splice(oldIndex, 1)
      if (!moved) {
        onSortState?.(false)
        return
      }
      next.splice(newIndex, 0, moved)

      next.forEach((item, index) => {
        item.weight = index + 1
      })

      // A computed may feed the grid (the caller then relies on `weight`);
      // only writable refs can be replaced.
      if (!isReadonly(items)) items.value = next
      updateCallback(next)

      // The drop also emits a click; keep the item from toggling selection.
      setTimeout(() => onSortState?.(false), 150)
    },
  })

  return true
}
