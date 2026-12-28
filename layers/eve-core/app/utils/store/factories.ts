// /layers/eve-core/app/utils/store/factories.ts
import { defineStore, type StoreDefinition, storeToRefs } from 'pinia'
import actions from './actions'

declare const __APP_ID__: string

function resolvePersist(id: string, persistOption?: boolean | Record<string, any>) {
  if (!persistOption) return false
  return persistOption
}

// --- 1. THE COLLECTION STORE WRAPPER ---
export function defineCollectionStore<TItem, Id extends string = string, S extends Record<string, any> = {}, G = {}, A = {}>(
  id: Id,
  options: {
    state?: () => S
    getters?: G & ThisType<S & { _data: TItem[] } & G>
    actions?: A & ThisType<A & S & { _data: TItem[] }>
    persist?: boolean | Record<string, any>
  } = {}
) {
  return defineStore(id, {
    state: () => ({
      _data: [] as TItem[],
      ...options.state?.()
    }),
    getters: {
      data: (state: any) => state._data as TItem[],
      ...options.getters
    },
    actions: {
      ...actions,
      ...options.actions
    },
    persist: resolvePersist(id, options.persist)
  }) as unknown as StoreDefinition<
    Id,
    S & { _data: TItem[] },
    G & { data: (state: any) => TItem[] },
    A & typeof actions
  >
}

// --- 2. THE ENTITY STORE WRAPPER ---
export function defineEntityStore<TEntity, Id extends string = string, S extends Record<string, any> = {}, G = {}, A = {}>(
  id: Id,
  options: {
    state: () => S & { _data: Partial<TEntity> }
    getters?: G & ThisType<S & { _data: TEntity } & G>
    actions?: A & ThisType<A & S & { _data: TEntity } & { set(v: TEntity): void; update(p: Partial<TEntity>): void }>
    persist?: boolean | Record<string, any>
  }
) {
  return defineStore(id, {
    state: options.state,
    getters: {
      data: (state: any) => state._data as TEntity,
      ...options.getters
    },
    actions: {
      set(value: TEntity) { this._data = value },
      update(partialValue: Partial<TEntity>) { this._data = { ...this._data, ...partialValue } },
      reset() { this._data = {} as TEntity },
      ...options.actions
    },
    persist: resolvePersist(id, options.persist)
  }) as unknown as StoreDefinition<
    Id,
    S & { _data: TEntity },
    G & { data: (state: any) => TEntity },
    A & { set(value: TEntity): void; update(partialValue: Partial<TEntity>): void; reset(): void }
  >
}


export function useStoreRefs<TStore extends () => any>(storeDefinition: TStore) {
  const storeInstance = storeDefinition()
  return storeToRefs(storeInstance) as ReturnType<typeof storeToRefs<ReturnType<TStore>>>
}
