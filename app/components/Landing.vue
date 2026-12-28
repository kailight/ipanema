<script lang="ts" setup>
// Публичная витрина Ipanema: представление системы (SaaS) для владельца зала и
// шаги подключения. Вынесена в компонент, потому что корень `/` показывает либо
// витрину (основной домен), либо публичную страницу бизнеса (поддомен).
const steps = [
  {
    icon: 'mdi:office-building-marker-outline',
    title: 'Регистрация компании',
    text: 'Создаёте бизнес и сразу получаете личный адрес вида vashe-imya.ipanema.app. Онбординг занимает пару минут — без звонков и менеджеров.',
  },
  {
    icon: 'mdi:door-open',
    title: 'Залы и расписание',
    text: 'Добавляете залы, указываете рабочие дни и часы. Каждый зал получает свой цвет в календаре, шаг сетки и правило онлайн-доступа.',
  },
  {
    icon: 'mdi:table-clock',
    title: 'Тарифы',
    text: 'Задаёте тарифные правила по дням недели и часам: будни, вечер, выходные. Система сама считает стоимость брони по этим правилам.',
  },
  {
    icon: 'mdi:calendar-check-outline',
    title: 'Онлайн-бронирование',
    text: 'Публикуете ссылку на бронь. Клиент выбирает зал, день и время, сразу видит цену и свободные окна — без переписки в мессенджерах.',
  },
  {
    icon: 'mdi:chart-timeline-variant-shimmer',
    title: 'Управление',
    text: 'Ведёте брони в календаре, работаете с клиентами, промокодами и аналитикой загрузки. Внешние системы подключаются через API и вебхуки.',
  },
]

const features = [
  { icon: 'mdi:calendar-month-outline', title: 'Календарь загрузки', text: 'Все залы и брони на одном полотне: занято, свободно, оплачено.' },
  { icon: 'mdi:cash-clock', title: 'Тарифная сетка', text: 'Гибкие правила по дням и часам, пересчёт стоимости брони на лету.' },
  { icon: 'mdi:account-multiple-outline', title: 'Клиентская база', text: 'Карточка клиента с историей визитов — по каждому бизнесу отдельно.' },
  { icon: 'mdi:ticket-percent-outline', title: 'Промокоды', text: 'Скидки на срок, для залов и на минимальную длительность брони.' },
  { icon: 'mdi:connection', title: 'Интеграции и API', text: 'Вебхуки с повторами и идемпотентностью, токены доступа для систем.' },
  { icon: 'mdi:chart-donut-variant', title: 'Аналитика', text: 'Выручка, загрузка залов, средний чек и топ клиентов за период.' },
]
</script>

<template lang="pug">
.wrap
  // --- Раздел 1: представление системы ---------------------------------------
  Section.hero
    .hero-bg
    .hero-overlay
    .hero-content
      Eyebrow SaaS для аренды залов
      h1.hero-title Ipanema
      p.hero-lead Система онлайн-бронирования залов для танцевальных студий и школ.
      p.hero-sub Подключите свой зал, настройте расписание и тарифы — и принимайте брони клиентов круглосуточно, без звонков и переписки.
      .hero-actions
        Button(type="primary" @click="navigateTo('/login')") Начать бесплатно
        Button(type="cancel" @click="navigateTo('/#features')") Возможности
      .hero-stats
        .stat
          .stat-value 24/7
          .stat-label приём броней
        .stat
          .stat-value ~15 мин
          .stat-label на подключение зала
        .stat
          .stat-value 1 окно
          .stat-label расписание и тарифы

  // --- Раздел 2: подключение и управление ------------------------------------
  Section#how.how
    .section-head
      Eyebrow Подключение
      h2.section-title Как подключить и вести свой зал
      p.section-lead Пять шагов от регистрации до первых онлайн-броней. Дальше зал живёт в одном окне: расписание, тарифы, клиенты и деньги.

    .steps
      Card(v-for="(step, i) in steps" :key="step.title" type="alpha").step
        .step-top
          Icon.step-icon(:name="step.icon")
          .step-num {{ String(i + 1).padStart(2, '0') }}
        Heading3 {{ step.title }}
        p.step-text {{ step.text }}

    .features-head(id="features")
      Eyebrow Управление
      h2.section-title Что уже внутри
    .features
      Card(v-for="f in features" :key="f.title" type="gamma").feature
        Icon.feature-icon(:name="f.icon")
        .feature-body
          .feature-title {{ f.title }}
          p.feature-text {{ f.text }}

    Card#start(type="beta").cta-card
      .cta-left
        Eyebrow Подключение
        Heading3 Заведите свой зал за 15 минут
        p.cta-text Регистрация компании, залы, расписание и первая онлайн-бронь — всё в одном сервисе.
      .cta-right
        Button(type="primary" @click="navigateTo('/login')") Создать зал
</template>

<style lang="stylus" scoped>
.wrap
  width 100%

// --- Hero -------------------------------------------------------------------
.hero
  position relative
  display flex
  align-items center
  justify-content center
  min-height 100vh
  overflow hidden
  padding calc(var(--navbar-height) + 4rem) 2rem 4rem
  text-align center

.hero-bg
  position absolute
  inset -3rem
  background-color var(--color-surface)
  background-image url('/hero-dance-hall.jpg')
  background-size cover
  background-position center
  // Лёгкое размытие: фон остаётся фотографией зала, но не спорит с текстом.
  filter blur(2.5px) saturate(1.05) brightness(0.92)
  transform scale(1.02)

.hero-overlay
  position absolute
  inset 0
  // Виньетка в центре держит заголовок читаемым, а по краям фотография видна.
  background radial-gradient(ellipse at 50% 45%, rgba(8, 8, 12, 0.5) 0%, rgba(8, 8, 12, 0.16) 52%, rgba(8, 8, 12, 0.04) 100%), linear-gradient(180deg, rgba(8, 8, 12, 0.26) 0%, rgba(8, 8, 12, 0.4) 58%, var(--color-surface-muted) 100%)

.hero-content
  position relative
  z-index 1
  max-width 56rem
  display flex
  flex-direction column
  align-items center
  color #fff
  :deep(.eyebrow)
    color rgba(255, 255, 255, 0.82)

.hero-title
  margin 0.25rem 0 0.75rem
  font-size clamp(3.4rem, 12vw, 8rem)
  font-weight 800
  letter-spacing 0.18em
  text-transform uppercase
  line-height 0.95
  color #fff
  text-shadow 0 0.2rem 2rem rgba(0, 0, 0, 0.45)

.hero-lead
  max-width 42rem
  font-size clamp(1.15rem, 2.2vw, 1.6rem)
  line-height 1.4
  color #fff

.hero-sub
  max-width 38rem
  margin-top 1rem
  font-size 1rem
  line-height 1.6
  color rgba(255, 255, 255, 0.78)

.hero-actions
  display flex
  flex-wrap wrap
  justify-content center
  gap 1rem
  margin-top 2.25rem

.hero-stats
  display flex
  flex-wrap wrap
  justify-content center
  gap 2.5rem
  margin-top 3rem
  padding-top 2rem
  border-top 1px solid rgba(255, 255, 255, 0.2)
  .stat
    text-align center
    .stat-value
      font-size 1.6rem
      font-weight 700
      letter-spacing 0.02em
      color #fff
    .stat-label
      margin-top 0.25rem
      font-size 0.85rem
      letter-spacing 0.04em
      color rgba(255, 255, 255, 0.7)

// --- How / onboarding -------------------------------------------------------
.how
  padding 5rem 2rem 1rem

.section-head
  max-width 48rem
  margin 0 auto 3rem
  text-align center

.section-title
  margin 0.25rem 0 0.75rem
  font-size clamp(1.8rem, 4vw, 2.6rem)
  font-weight 700
  line-height 1.15
  color var(--color-text)

.section-lead
  font-size 1.05rem
  line-height 1.6
  color var(--color-text-muted)

.steps
  display grid
  // Пять шагов держатся в один ряд на широком экране и переносятся на узком.
  grid-template-columns repeat(auto-fit, minmax(12.5rem, 1fr))
  gap 1.25rem
  max-width 80rem
  margin 0 auto

.step
  display flex
  flex-direction column
  gap 0.75rem
  min-height 100%
  .step-top
    display flex
    align-items center
    justify-content space-between
    .step-icon
      font-size 2rem
      color var(--color-main-text)
    .step-num
      font-family var(--font-family-mono)
      font-size 1.1rem
      color var(--color-text-muted)
  .step-text
    margin 0
    font-size 0.95rem
    line-height 1.55
    color var(--color-text-muted)

.features-head
  max-width 48rem
  margin 4.5rem auto 2rem
  text-align center

.features
  display grid
  grid-template-columns repeat(auto-fit, minmax(16rem, 1fr))
  gap 1.25rem
  max-width 80rem
  margin 0 auto

.feature
  display flex
  gap 1rem
  align-items flex-start
  .feature-icon
    flex 0 0 auto
    font-size 1.8rem
    color var(--color-on-secondary)
  .feature-title
    font-weight 600
    font-size 1.05rem
  .feature-text
    margin 0.35rem 0 0
    font-size 0.92rem
    line-height 1.5
    color var(--color-on-secondary)

.cta-card
  display flex
  flex-wrap wrap
  align-items center
  justify-content space-between
  gap 1.5rem
  max-width 80rem
  margin 3.5rem auto 0
  .cta-text
    max-width 34rem
    margin 0.5rem 0 0
    color var(--color-text-muted)
    line-height 1.5

@media (max-width: 640px)
  .hero
    padding-left 1.25rem
    padding-right 1.25rem
  .how
    padding-left 1.25rem
    padding-right 1.25rem
  .cta-card
    flex-direction column
    align-items stretch
</style>
