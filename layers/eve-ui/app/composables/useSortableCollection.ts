import { useSortable } from "@vueuse/integrations/useSortable";

const useSortableCollection = (sortableWrapper:any, sortableItems:any, updateMethod:any) => {

  if (!sortableWrapper) {
    console.error('useSortableCollection: sortableWrapper must be an element ref!') // const elementName = ref(null)
    return
  }
  if (!sortableItems || !Array.isArray(sortableItems.value)) {
    console.error('useSortableCollection: sortableWrapper must be an element ref!') // const elementName = ref(null)
    return
  }
  if (!updateMethod) {
    console.error('useSortableCollection: updateMethod must be a function that updates whole collection (for instance, store update method)')
    return
  }

  console.warn('here', sortableWrapper, sortableItems)

  useSortable(sortableWrapper, sortableItems, {
    handle: '.drag-handle',
    onUpdate: (el:any) => {
      console.info('onUpdate()', el)

      const oldIndex = el.oldIndex
      const newIndex = el.newIndex
      const newCollection = [...sortableItems.value]
      console.info('element', oldIndex, 'moved to', newIndex);
      const oldItem = newCollection.splice(oldIndex, 1)[0]
      newCollection.splice(newIndex,0, oldItem)
      newCollection.forEach( (item,i) => {
        const newWeight = i+1
        console.info(item.title,newWeight);
        item.weight = newWeight
      })
      nextTick( () => {
        updateMethod(newCollection)
      })
    }
  })


}

export default useSortableCollection