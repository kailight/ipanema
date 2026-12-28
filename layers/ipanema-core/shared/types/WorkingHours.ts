/**
 * Рабочее окно зала. `weekday` — как в JS/`dayjs`: 0 — воскресенье, 1 — понедельник,
 * …, 6 — суббота. Время — локальное время бизнеса, формат `HH:mm`.
 */
export default interface WorkingHours {
  weekday: number
  from: string
  to: string
}
