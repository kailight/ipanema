const total:Ref<number> = ref(0)

export default function useGlobalTotal() {
  return total
}