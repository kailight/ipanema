/**
 * Вход по телефону и одноразовому коду (ТЗ 3.1).
 *
 * Паролей нет: запрашиваем код, подтверждаем — и сервер кладёт сессию в
 * HTTP-only cookie. `verify` сразу кладёт аккаунт в `UserStore`, поэтому шапка и
 * сторожевой middleware кабинета видят вход.
 */
export default function useAuth() {
  const { get, post } = useApi()
  const userStore = UserStore()
  const { success } = useToaster()

  const requestCode = (phone: string, purpose: 'client' | 'staff' = 'client') =>
    post<{ ok: boolean, phone: string, devCode?: string | null }>('auth/request-code', { phone, purpose })

  const verify = async (payload: {
    phone: string
    code: string
    purpose?: 'client' | 'staff'
    name?: string
  }) => {
    const data = await post<any>('auth/verify', payload)
    if (data?.account) userStore.setUser(data.account)
    return data
  }

  /** Кто вошёл по серверной сессии: восстанавливает состояние после перезагрузки. */
  const session = () => get<{ account: any, business: any, role: string | null }>('session/current')

  /** Завершает сессию на сервере и чистит локальный стор. */
  const signOut = async () => {
    try {
      await post('account/signOut')
    } catch {
      // Даже если запрос не прошёл, локальный выход должен состояться.
    }
    useBusiness().reset()
    userStore.reset()
    success('Вы вышли из кабинета')
    await navigateTo('/')
  }

  return { requestCode, verify, session, signOut }
}
