import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'

// Плагины подключаются один раз на клиенте: серверный день уже расширяет dayjs
// в `server/utils/time.ts`, но клиентские утилиты форматирования нуждаются в том
// же наборе (UTC + таймзоны).
dayjs.extend(utc)
dayjs.extend(timezone)

export default defineNuxtPlugin(() => {})
