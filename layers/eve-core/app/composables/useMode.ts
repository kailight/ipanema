export default function useMode() {
  const runtimeConfig = useRuntimeConfig()
  return runtimeConfig.public.env.MODE
}
