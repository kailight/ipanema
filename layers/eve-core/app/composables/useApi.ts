const defaultHeaders = {
  'Content-Type': 'application/json; charset=utf-8',
  'Accept': 'application/json; charset=utf-8',
}

interface ApiError {
  code: number
  message: string
}

const requestInProgress = ref(false)

export default function useApi() {
  const nuxtApp = useNuxtApp()
  const { API_BASE_URI: BASE } = useEnv()
  const { error: toastError, warning: toastWarning } = useToaster()
  // During SSR, internal API calls must forward the incoming cookies/headers,
  // otherwise auth-protected endpoints answer "Not authorized".
  const requestFetch = import.meta.server ? useRequestFetch() : null

  if (!BASE) {
    console.error('API_BASE_URI is not set in .env')
  }

  const headers = computed(() => {
    const currentHeaders: Record<string, string> = { ...defaultHeaders }
    // if (accessToken) {
    //   currentHeaders['Authorization'] = 'Bearer ' + accessToken.value
    // }
    return currentHeaders
  })

  const makeUrl = (endpoint: string) => `${BASE}${endpoint}`

  const handleError = (code: number, message?: string) => {
    if (code >= 500) {
      if (message) {
        toastError(message)
        throw { code, message } as ApiError
      } else {
        toastWarning('Unknown error')
        throw { code, message: 'Unknown error' } as ApiError
      }
    }

    // 4xx errors carry a localized, user-facing message from Err(). ACL 401/403
    // responses have no data.message, so they stay silent instead of toasting
    // on every background permission probe.
    if (code >= 400 && message) {
      toastError(message)
      throw { code, message } as ApiError
    }
  }

  const request = async <T>(
                          method: 'GET' | 'POST',
                          endpoint: string,
                          params: any = undefined
  ): Promise<T> => {
    const url = makeUrl(endpoint)
    const cacheKey = `api:${method}:${endpoint}:${JSON.stringify(params ?? {})}`

    // Client hydration: return the SSR payload without firing a second request
    if (import.meta.client && nuxtApp.isHydrating && cacheKey in nuxtApp.payload.data) {
      return nuxtApp.payload.data[cacheKey] as T
    }

    requestInProgress.value = true

    try {
      const data = await (requestFetch ?? $fetch)<T>(url, {
        method,
        ...(method === 'GET' ? { query: params } : { body: params }),
        headers: headers.value,
      })

      // Server: store response in Nuxt's SSR payload for client hydration
      if (import.meta.server) {
        nuxtApp.payload.data[cacheKey] = data
      }

      return data
    } catch (err: any) {
      const statusCode = err.statusCode || err.status || 500
      // h3 nests `createError({ data })` under `data`; endpoints can mark that
      // payload `silent` when they render their own dialog instead of a toast.
      const errorData = err.data?.data ?? err.data
      if (errorData?.silent) return errorData as T

      const errorMessage = err.data?.message

      handleError(statusCode, errorMessage)
      return err.data as T
    } finally {
      requestInProgress.value = false
    }
  }

  const get = <T>(endpoint: string, params: any = undefined) =>
                          request<T>('GET', endpoint, params)

  const post = <T>(endpoint: string, params: any = undefined) =>
                          request<T>('POST', endpoint, params)

  return {
    get,
    post,
    requestInProgress,
  }
}