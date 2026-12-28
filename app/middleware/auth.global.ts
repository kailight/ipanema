/**
 * Глобальный сторож Ipanema.
 *
 * Публичная часть:
 * - основной домен (`localhost`, `ipanema.app`) — витрина SaaS и служебные
 *   страницы (`/login`, `/b/<slug>`);
 * - поддомен бизнеса (`example.localhost`) — публичная страница брони. Её
 *   отдаёт сам корневой маршрут (`app/pages/index.vue` решает по `useTenant`),
 *   поэтому сторожа ради редиректа здесь нет.
 *
 * Приватная часть: `/dashboard/*` доступен только вошедшему с бизнесом. Гостя
 * отправляем на `/login` с возвратом, а аккаунт без бизнеса — в онбординг.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (!to.path.startsWith('/dashboard')) return

  const business = useBusiness()
  if (!business.business.value) {
    await business.load()
  }
  if (business.business.value) return

  // Бизнеса нет: отличаем гостя от аккаунта, которому ещё нужен онбординг.
  const { session } = useAuth()
  const data = await session().catch(() => null)
  if (data?.account?._id) {
    if (data.business) {
      // Бизнес есть на сервере, но текущий ответ его не отдал — перечитаем.
      await business.load(true)
      if (business.business.value) return
    }
    return navigateTo('/onboarding')
  }

  return navigateTo({ path: '/login', query: { next: to.fullPath } })
})
