<script setup lang="ts">
// Онбординг бизнеса (ТЗ 3.2): владелец заводит зал и сразу получает рабочий
// кабинет — с одной площадкой, одним залом и базовым тарифом.
definePageMeta({ layout: 'auth' })

const { post } = useApi()
const { success } = useToaster()
const business = useBusiness()

const form = reactive({
  name: '',
  slug: '',
  hallName: 'Основной зал',
  pricePerHour: 1500,
  timezone: 'Europe/Moscow',
  currency: 'RUB',
  address: '',
  phone: '',
})

const busy = ref(false)

const timezones = [
  { title: 'Москва (UTC+3)', value: 'Europe/Moscow' },
  { title: 'Калининград (UTC+2)', value: 'Europe/Kaliningrad' },
  { title: 'Екатеринбург (UTC+5)', value: 'Asia/Yekaterinburg' },
  { title: 'Новосибирск (UTC+7)', value: 'Asia/Novosibirsk' },
]

const submit = async () => {
  if (busy.value) return
  busy.value = true
  try {
    const data = await post<{ business: any, created: boolean }>('business/onboarding', form)
    if (data?.business) {
      success(data.created ? 'Бизнес создан' : 'Бизнес уже создан')
      business.reset()
      await business.load(true)
      await navigateTo('/dashboard')
    }
  } finally {
    busy.value = false
  }
}
</script>

<template lang="pug">
Card(type="alpha").onboarding
  h1.title Создайте свой зал
  p.lead Пара минут — и у вас есть личный кабинет, площадка, зал и тариф. Дальше можно настроить всё детально.

  EInput(v-model="form.name" label="Название студии" placeholder="Студия танцев «Ипанема»")
  .grid
    EInput(v-model="form.slug" label="Адрес (поддомен)" placeholder="ipanema-studio" hint="Латиница и дефисы; можно оставить пустым")
    EInput(v-model="form.hallName" label="Название первого зала" placeholder="Большой зал")
  .grid
    EInput(v-model="form.pricePerHour" type="number" label="Цена часа, ₽" placeholder="1500")
    ESelect(v-model="form.timezone" label="Часовой пояс" :options="timezones")
  EInput(v-model="form.address" label="Адрес площадки" placeholder="Москва, ул. Танцевальная, 1")
  EInput(v-model="form.phone" label="Телефон для клиентов" placeholder="+7 495 000-00-01")

  EButton.cta(type="primary" :disabled="busy" @click="submit") Создать бизнес
</template>

<style lang="stylus" scoped>
.onboarding
  display flex
  flex-direction column
  gap 1rem

.title
  margin 0
  font-size var(--type-2xl)
  font-weight 700

.lead
  margin 0 0 0.5rem
  font-size var(--type-sm)
  line-height 1.5
  color var(--color-text-muted)

.grid
  display grid
  grid-template-columns 1fr 1fr
  gap 1rem

@media (max-width: 520px)
  .grid
    grid-template-columns 1fr

.cta
  margin-top 0.5rem
</style>
