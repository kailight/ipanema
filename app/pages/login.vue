<script setup lang="ts">
// Вход по телефону и одноразовому коду (ТЗ 3.1). Паролей нет: в демо код всегда
// 0000, и сервер возвращает его в ответе, чтобы подсказать на экране.
//
// Справа от формы — подсказка с демо-телефонами (по одному пользователю в строке):
// по клику телефон подставляется в поле. Список клиентов — самые активные, по числу
// броней в сиде (`scripts/seed-ipanema.mjs`); кодовый шаг у всех один и тот же.
// Раскладку подключаем вручную через <NuxtLayout name="auth">: страница должна
// передать ей именованный слот `side`, а Nuxt не прокидывает именованные слоты
// страницы в раскладку — при `layout: 'auth'` подсказка молча не рендерилась.
definePageMeta({ layout: false })

const route = useRoute()
const { requestCode, verify } = useAuth()
const { post } = useApi()
const { error: toastError } = useToaster()

const phone = ref(String(route.query.phone || ''))
const code = ref('')
const name = ref('')
const asStaff = ref(false)
const step = ref<'phone' | 'code'>('phone')
const busy = ref(false)
const devCode = ref<string | null>(null)

const purpose = computed(() => (asStaff.value ? 'staff' : 'client'))

/**
 * Демо-доступы из сида. Первые две строки — сотрудники студии, дальше — клиенты,
 * у которых больше всего броней (телефоны — как в базе). Каждый пользователь
 * показывается отдельной строкой.
 */
const demoLogins = [
  { label: 'владелец', phone: '+79990000001', name: 'Ольга Владелец', staff: true },
  { label: 'сотрудник', phone: '+79990000002', name: 'Иван Администратор', staff: true },
  { label: 'клиент#1', phone: '+79995000002', name: 'Мария Левина', staff: false },
  { label: 'клиент#2', phone: '+79995000003', name: 'Дмитрий Орлов', staff: false },
  { label: 'клиент#3', phone: '+79995000004', name: 'Ольга Ким', staff: false },
  { label: 'клиент#4', phone: '+79995000005', name: 'Сергей Гущин', staff: false },
  { label: 'клиент#5', phone: '+79995000012', name: 'Вера Астахова', staff: false },
]

/** +79995000002 → «+7 999 500-00-02». */
const prettyPhone = (raw: string) => {
  const digits = String(raw).replace(/\D/g, '')
  if (digits.length !== 11) return raw
  return `+${digits[0]} ${digits.slice(1, 4)} ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`
}

/** Подставляет телефон в форму и переключает «я сотрудник» под выбранного пользователя. */
const pickPhone = (value: string, staff = false) => {
  phone.value = value
  asStaff.value = staff
  step.value = 'phone'
}

const requestPhoneCode = async () => {
  if (busy.value) return
  busy.value = true
  try {
    const data = await requestCode(phone.value, purpose.value)
    if (data?.ok) {
      devCode.value = data.devCode || null
      step.value = 'code'
    }
  } finally {
    busy.value = false
  }
}

const submitCode = async () => {
  if (busy.value) return
  busy.value = true
  try {
    const data = await verify({
      phone: phone.value,
      code: code.value,
      purpose: purpose.value,
      name: name.value || undefined,
    })

    // Владельца и сотрудника ведём в кабинет; клиента — в его кабинет броней.
    const redirect = String(route.query.redirect || route.query.next || '')
    if (redirect) return await navigateTo(redirect)

    if (data?.business) return await navigateTo('/dashboard')
    if (data?.account?.role === 'user') return await navigateTo('/cabinet')
    return await navigateTo('/onboarding')
  } catch (e) {
    // useApi уже показал текст ошибки тостом.
  } finally {
    busy.value = false
  }
}
</script>

<template lang="pug">
NuxtLayout(name="auth")
  template(#side)
    .side-card
      h2.side-title Демо-доступ
      p.side-lead Код подтверждения всегда <b>0000</b>. Нажмите на строку — телефон подставится в форму.
      ul.side-list
        li(v-for="item in demoLogins" :key="item.phone")
          button.side-phone(type="button" :title="item.name" @click="pickPhone(item.phone, item.staff)")
            span.ph-label {{ item.label }}
            span.ph-num {{ prettyPhone(item.phone) }}

  Card(type="alpha").login
    template(v-if="step === 'phone'")
      h1.title Вход в кабинет
      p.lead Введите телефон — пришлём код подтверждения. Пароль не нужен.
      EInput(
        v-model="phone"
        type="tel"
        label="Телефон"
        placeholder="+7 999 000-00-01"
        @keydown.enter="requestPhoneCode"
      )
      label.staff-row
        Checkbox(v-model="asStaff")
        span Я сотрудник зала
      EButton.cta(type="primary" :disabled="busy" @click="requestPhoneCode") Получить код
      p.hint.dim Демо-код всегда 0000 — отдельно вводить не нужно.

    template(v-else)
      h1.title Введите код
      p.lead Код отправлен на {{ phone }}.
      p.code-hint(v-if="devCode") Демо-код: {{ devCode }}
      EInput(
        v-model="code"
        type="tel"
        label="Код из сообщения"
        placeholder="0000"
        @keydown.enter="submitCode"
      )
      EInput(
        v-if="asStaff"
        v-model="name"
        label="Имя сотрудника"
        placeholder="Как к вам обращаться"
      )
      .actions
        EButton(type="cancel" :disabled="busy" @click="step = 'phone'") Назад
        EButton(type="primary" :disabled="busy" @click="submitCode") Войти
</template>

<style lang="stylus" scoped>
.login
  display flex
  flex-direction column
  gap 1rem

.title
  margin 0
  font-size var(--type-2xl)
  font-weight 700

.lead
  margin 0
  font-size var(--type-sm)
  line-height 1.5
  color var(--color-text-muted)

.code-hint
  margin 0
  padding 0.6rem 0.8rem
  border-radius 0.6rem
  background-color var(--color-main-soft)
  color var(--color-main-text)
  font-weight 600
  font-size var(--type-sm)

.staff-row
  display flex
  align-items center
  gap 0.5rem
  font-size var(--type-sm)
  color var(--color-text-muted)
  cursor pointer

.cta
  margin-top 0.25rem

.actions
  display flex
  justify-content space-between
  gap 1rem
  margin-top 0.5rem

.dim
  font-size 0.8rem
  line-height 1.5
  color var(--color-text-muted)

// --- Подсказка с демо-доступами (слот `side` раскладки auth) ---
.side-card
  display flex
  flex-direction column
  gap 0.75rem
  padding 1.1rem 1.2rem
  border-radius 0.9rem
  border 1px solid var(--color-main-border)
  background-color var(--color-surface)
  box-shadow 0 18px 40px -28px unquote('color-mix(in oklab, var(--color-main) 55%, transparent)')

.side-title
  margin 0
  font-size var(--type-lg)
  font-weight 700

.side-lead
  margin 0
  font-size var(--type-xs)
  line-height 1.5
  color var(--color-text-muted)
  b
    color var(--color-main-text)

.side-list
  list-style none
  margin 0
  padding 0
  display flex
  flex-direction column
  gap 0.3rem

.side-phone
  width 100%
  display flex
  align-items baseline
  justify-content space-between
  gap 0.75rem
  padding 0.45rem 0.6rem
  border 1px solid transparent
  border-radius 0.5rem
  background-color var(--color-surface-muted)
  color var(--color-text)
  font inherit
  text-align left
  cursor pointer
  transition background-color 0.15s ease, border-color 0.15s ease
  &:hover
    border-color var(--color-main-border)
    background-color var(--color-main-soft)

.ph-label
  font-size var(--type-sm)
  color var(--color-text-muted)

.ph-num
  font-family var(--font-family-mono, monospace)
  font-size var(--type-sm)
  font-weight 600
</style>
