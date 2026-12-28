/**
 * Проверка «база уже наполнена?» для контейнера.
 *
 * Entrypoint вызывает этот скрипт перед стартом приложения: если демо-бизнеса
 * ещё нет (первый запуск, пустой том Mongo), он создаёт демо-данные через
 * `pnpm seed`; если данные на месте — ничего не трогает, чтобы не затирать
 * изменения сотрудника при перезапуске контейнера.
 *
 * Код выхода: 0 — демо-бизнес найден, 1 — базы нет или она пуста.
 */
import { MongoClient } from 'mongodb'

const URI = process.env.MONGODB_URI
  || `mongodb://${process.env.DB_HOST || '127.0.0.1'}:${process.env.DB_PORT || 27017}`
const DB_NAME = process.env.DB_DATABASE || 'ipanema'
const SLUG = process.env.SEED_SLUG || 'example'

const client = new MongoClient(URI, { serverSelectionTimeoutMS: 5000 })
let seeded = false

try {
  await client.connect()
  const count = await client.db(DB_NAME).collection('businesses').countDocuments({ slug: SLUG })
  seeded = count > 0
} catch (error) {
  console.error('Не удалось проверить демо-данные:', error.message)
} finally {
  await client.close().catch(() => {})
}

process.exit(seeded ? 0 : 1)
