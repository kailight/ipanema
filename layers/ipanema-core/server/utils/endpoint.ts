import { createError } from 'h3'
import { DomainError } from './errors'

/**
 * Обёртка обработчика: превращает `DomainError` в HTTP-ответ с осмысленным
 * кодом и машиночитаемым `data.code`, а остальные ошибки пропускает дальше.
 * Клиентский `useApi` читает `data.message` для тоста.
 */
export function defineIpnHandler<T>(handler: (event: any) => Promise<T> | T) {
  return defineEventHandler(async (event) => {
    try {
      return await handler(event)
    } catch (error: any) {
      if (error instanceof DomainError) {
        throw createError({
          statusCode: error.status,
          statusMessage: error.code,
          message: error.message,
          data: {
            code: error.code,
            message: error.message,
            ...(error.details ? { details: error.details } : {}),
          },
        })
      }
      throw error
    }
  })
}
