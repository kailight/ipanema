<script setup lang="ts">
// Вход по телефону и одноразовому коду (ТЗ 3.1). Паролей нет: в демо код всегда
// 0000, и сервер возвращает его в ответе, чтобы подсказать на экране.
definePageMeta({ layout: 'auth' })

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
    p.hint.dim Демо-доступ: владелец +7 999 000-00-01, сотрудник +7 999 000-00-02, клиент +7 999 000-00-09.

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
</style>
