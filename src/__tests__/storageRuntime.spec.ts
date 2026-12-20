import { describe, expect, it } from 'vitest'
import {
  flushStorageWrites,
  hasPendingStorageWrites,
  scheduleStorageFlush,
  trackStorageWrite,
} from '../utils/storageRuntime'
import { coordinate, hasQueuedWrites } from '../utils/storageCoordinator'

describe('storage runtime write coordination', () => {
  it('flushes scheduled saves and waits for writes scheduled by those saves', async () => {
    let completed = false
    let unregister: () => void = () => {}
    unregister = scheduleStorageFlush(() => {
      unregister()
      trackStorageWrite(
        Promise.resolve().then(() => {
          completed = true
        }),
      )
    })

    expect(hasPendingStorageWrites()).toBe(true)
    await flushStorageWrites()
    expect(completed).toBe(true)
    expect(hasPendingStorageWrites()).toBe(false)
  })

  it('continues until a write-created save has also completed', async () => {
    let completed = false
    let unregisterFirst: () => void = () => {}
    unregisterFirst = scheduleStorageFlush(() => {
      unregisterFirst()
      trackStorageWrite(
        Promise.resolve().then(() => {
          let unregisterSecond: () => void = () => {}
          unregisterSecond = scheduleStorageFlush(() => {
            unregisterSecond()
            completed = true
          })
        }),
      )
    })

    await flushStorageWrites()
    expect(completed).toBe(true)
    expect(hasPendingStorageWrites()).toBe(false)
  })

  it('drains the shared store queue through the application boundary', async () => {
    let completed = false
    coordinate(
      () =>
        Promise.resolve().then(() => {
          completed = true
        }),
      () => undefined,
    )

    expect(hasQueuedWrites()).toBe(true)
    expect(hasPendingStorageWrites()).toBe(true)
    await flushStorageWrites()
    expect(completed).toBe(true)
    expect(hasQueuedWrites()).toBe(false)
  })
})
