<script setup lang="ts">
import dayjs from 'dayjs'

const props = defineProps({
  modelValue: {
    required: true
  },
  size: {
    type: String,
    default: 'md'
  },
  whitelistedDaysOfWeek: {
    type: Array,
    default: [],
    required: false
  },
  blacklistedDaysOfWeek: {
    type: Array,
    default: [],
    required: false
  },
  blacklistedDates: {
    type: Array<string>,
    default: [],
    required: false
  },
  multiple: {
    type: Boolean,
    default: false,
    required: false
  },
  color: {
    type: String,
    default: 'success',
    required: false
  },
  locale: {
    type: String,
    default: 'en',
    required: false
  },
  confirm: {
    type: Boolean,
    default: false,
    required: false
  }
})

const emit = defineEmits(['update:modelValue'])

const multiple = computed( () => Array.isArray(props.modelValue) ? true : false )
const confirmation = computed( () => props.confirm )

const d:Ref<any> = ref({
  date: null,
  firstDayDoW: 1,
  year: new Date().getFullYear(),
  month: new Date().getMonth(),
  dim: 31,
})

const gaps = computed( () => {
  const date = cdate(1)
  let firstDayDoW = date.day() - 1
  firstDayDoW = firstDayDoW === -1 ? 6 : firstDayDoW
  const gaps:Array<number> = []
  for (let i=1; i <= firstDayDoW; i++) {
    gaps.push(i);
  }
  return gaps
})

const days = computed( () => {
  const date = dayjs().set('day', 1).set('month', month.value).set('year', year.value)
  const dim = date.daysInMonth()
  console.info('date', date.format('YYYY-MM-DD'), 'dim',dim)
  const days:Array<number> = []
  for (let i=1; i <= dim; i++) {
    days.push(i)
  }
  console.info('days.length',days.length)
  return days
})

const computeMonth = () => {
  console.info('computeMonth()', year.value, month.value)
  const date = dayjs()
  date.set('year', year.value)
  date.set('month', month.value)
  date.set('day', 1)
  d.value.date = date
}

const daynames = {
  en: [
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
    'Sun'
  ],
  es: [
    'Lun',
    'Mar',
    'Mié',
    'Jue',
    'Vie',
    'Sáb',
    'Dom'
  ],
  ru: [
    'Пн',
    'Вт',
    'Ср',
    'Чт',
    'Пт',
    'Сб',
    'Вс'
  ]
}

const cdate = (day:number) => {
  const _date = new Date()
  _date.setHours(0)
  _date.setMinutes(0)
  _date.setMonth(month.value)
  _date.setFullYear(year.value)
  _date.setDate(day)
  return dayjs(_date)
}

const isDisabled = (day:number) => {
  // console.warn('isDisabled', day)
  const date = cdate(day)
  const ymd = date.format('YYYY-MM-DD')
  const dow = date.day() || 7

  // console.info('dow',dow)

  // console.info('blacklistedDaysOfWeek.value', blacklistedDaysOfWeek.value)
  // console.info('dow: '+dow, blacklistedDaysOfWeek.value, blacklistedDaysOfWeek.value.includes(dow), ymd)

  const disabled = (
    blacklistedDaysOfWeek.value.includes(dow)
    ||
    props.blacklistedDates.includes(ymd)
  )

  // console.info('disabled', disabled)
  return disabled
}

const blacklistedDaysOfWeek:ComputedRef<Array<number>> = computed( () => {
  const collector:Array<number> = []
  if (props.whitelistedDaysOfWeek?.length) {
    const days = Array(1,2,3,4,5,6,7)
    for (let n = 1; n < 8; n++) {
      if (!props.whitelistedDaysOfWeek.includes(n)) {
        collector.push(n)
      }
    }
  }
  else if (props.blacklistedDaysOfWeek?.length) {
    return props.blacklistedDaysOfWeek
  }
  return collector
})

const isToday = (day:number) => {
  const date = cdate(day).format('YYYY-MM-DD')
  const today = dayjs().format('YYYY-MM-DD')
  return date === today
}

const isSelected = (day:number) => {
  const v = selected.value
  const date = cdate(day).format('YYYY-MM-DD')

  // console.info('isSelected', v, 'date', date)

  if (multiple.value) {
    return v.includes(date)
  }
  if (!multiple.value) {
    return v[0] === date
  }

  return 
}

watch( props, (newVal) => {
  console.info('watch',newVal)
})

const month = computed( {
  get() {
    return d.value.month
  },
  set(n:number) {
    console.info('month.set',n)
    d.value.month = n
    computeMonth()
    return true
  }
})

const year = computed( {
  get() {
    return d.value.year
  },
  set(y:number) {
    console.info('year.set',y)
    d.value.year = y
    computeMonth()
    return true
  }
})

const prevMonth = () => {
  const prev = month.value
  month.value = month.value-1
  if (prev == 12) {
    year.value--
  }
}
const nextMonth = () => {
  month.value = month.value+1
  console.info('month.value', month.value)
  if (month.value == 12) {
    year.value++
  }
}


const getClasses = (day:number) => {
  const classes = []
  if (isDisabled(day)) {
    classes.push('d')
  }
  if (isToday(day)) {
    classes.push('td')
  }
  if (isSelected(day)) {
    console.info('selected',day)
    classes.push('s')
  }
  const reactiveClasses = ref(classes)
  return reactiveClasses.value
  return classes
}

/**
 * inner modelValue array in all cases
 */
const selected:Ref<Array<string>> = ref([])

const emitUpdate = () => {
  console.info('emitUpdate',confirmation.value, multiple.value)
  
  if (multiple.value) {
    emit('update:modelValue', selected.value)  
  }
  if (!multiple.value) {
    emit('update:modelValue', selected.value[0])
  }
}

const onClick = (day:number) => {
  console.info('onClick()',day, month.value, year.value)
  const date = cdate(day)
  const ymd = date.format('YYYY-MM-DD')
  if (multiple.value) {
    const i = selected.value.indexOf(ymd)
    if (i >= 0) {
      selected.value.splice(i,1)
    }
    if (i === -1) {
      selected.value.push(ymd)
    }
  }
  if (!multiple.value) {
    selected.value = [ymd]
  }
  if (!confirmation.value) {
    emitUpdate()
  }
}

const onConfirm = () => {
  console.info('onConfirm()')
  emitUpdate()
}

const _monthTitle = computed( () => {
  const monthTitle = dayjs().set('year', year.value).set('month', month.value).format('MMMM')
  // console.info('monthTitle', monthTitle)
  return monthTitle
})

computeMonth()
// const classes = computed( () => [size.value].join(' ') )


const root = ref(null)
let closeOptionListListener:any
onMounted( () => {
  closeOptionListListener = window?.addEventListener('click', (e) => {
    if ( root.value && !root.value.contains(e.target) ) {
      emitUpdate()
    }
  })
  selected.value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
})

onUnmounted( () => {
  window.removeEventListener('click', closeOptionListListener)
})
</script>

<template>
<div class="v-calendar" :class="color" ref="root">
  <div class="controls">
    <div class="prev" @click="prevMonth()">
      <Icon name="mdi:chevron-left"></Icon>
    </div>
    <div class="cur">{{_monthTitle}}</div>
    <div class="next" @click="nextMonth()">
      <Icon name="mdi:chevron-right"></Icon>
    </div>
  </div>
  <i class="t" v-for="d of (daynames[props.locale] || daynames.en)">{{d}}</i>
  <i class="e" v-for="gap of gaps"></i>
  <i v-for="day of days" :class="getClasses(day)" @click="onClick(day)"><b>{{day}}</b></i>
  <div class="buttons" v-if="props.confirm">
    <EButton type="primary" @click="onConfirm()">ok</EButton>
  </div>
</div>
</template>

<style lang="stylus" scoped>
// The calendar used to hardcode a light paper palette, so it ignored the theme
// and rendered light text on a light sheet anywhere the site is dark. It now
// derives from the eve-ui control tokens, the same surface/ink/border an input
// uses, with neutral fallbacks for a site that has not defined them yet.
// `--calendar-*` stays as a local alias so an app can retune the calendar alone.
.v-calendar
  --calendar-surface var(--control-background-color, #fffcf9)
  --calendar-surface-muted var(--control-disabled-background-color, #f0ebe6)
  --calendar-text var(--control-text-color, #2f2a26)
  --calendar-muted var(--control-placeholder-color, #777)
  --calendar-border var(--control-border-color, #cba)
  --calendar-on-accent unquote('hsl(var(--color-main-h), 20%, 12%)')
  --calendar-today var(--color-warning, #fdb)
  --calendar-selected var(--color-success, #cfc)
  --calendar-selected-danger var(--color-danger, #fcc)
  // Seven day columns: the popup fills the field, so a wide desktop field would
  // stretch the squares into slabs. 22rem keeps them square-ish while still
  // matching a 360/375 phone field. Retune per app by overriding this token.
  --calendar-max-width 22rem
  position relative
  display grid
  grid-template-columns repeat(7, 1fr)
  grid-template-rows auto
  grid-auto-flow dense row
  padding 0.2rem
  border 1px solid var(--calendar-border)
  gap 0.2rem
  width auto
  min-width min-content
  max-width var(--calendar-max-width, 20rem)
  background var(--calendar-surface)
  color var(--calendar-text)
  .controls
    background-color var(--calendar-surface-muted)
    color var(--calendar-text)
    grid-column 1/-1
    display grid
    grid-template-columns 1.2rem 1fr 1.2rem
    grid-template-rows 1fr
    gap 0.2rem
    padding 0.35rem 0 0.35rem
    .cur
      text-align center
      font-size var(--type-sm)
      align-self center
    .next, .prev
      user-select none
      cursor pointer
      display flex
      justify-content center
      align-items center
      &:hover
        color var(--color-main-text)
  > i
    user-select none
    font-style normal !important
    border 1px solid var(--calendar-border)
    padding 0.2rem
    aspect-ratio 1
    cursor pointer
    width 100%
    height 100%
    display flex
    justify-content center
    align-items center
    font-size var(--type-sm)
    b
      width 100%
      height 100%
      border-radius 50%
      font-weight inherit
      display flex
      justify-content center
      align-items center
  > i.e
    border 0  
  > i.t
    display flex
    justify-content center
    align-items center
    border 0
    font-size var(--type-xs)
    color var(--calendar-muted)
    font-weight 400
    padding 0.2rem 0
  > i.d
    color var(--calendar-muted)
    opacity 0.55
    pointer-events none
  > i.td
    b
      background-color var(--calendar-today)
      color var(--calendar-on-accent)
  > i.s
    b
      font-weight 600
      background-color var(--calendar-selected)
      color var(--calendar-on-accent)
  .buttons
    grid-column 1/-1
    display flex
    justify-content flex-end
    margin-top 0.2rem

.v-calendar.success
  > i.s
    b
      background-color var(--calendar-selected)

.v-calendar.danger
  > i.s
    b
      background-color var(--calendar-selected-danger)
</style>
