export default function useEnv() {
  const runtimeConfig = useRuntimeConfig()
  return runtimeConfig.public.env
}