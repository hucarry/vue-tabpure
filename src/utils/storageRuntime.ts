import { hasUnsavedChanges } from './storageAdapter'
import { drainWrites, hasQueuedWrites } from './storageCoordinator'

/** Application level coordination for pending persistence work. */
const scheduledFlushes = new Set<() => void>()
const activeWrites = new Set<Promise<unknown>>()

export function scheduleStorageFlush(flush: () => void) {
  scheduledFlushes.add(flush)
  return () => {
    scheduledFlushes.delete(flush)
  }
}

export function trackStorageWrite<T>(write: Promise<T>) {
  activeWrites.add(write)
  void write.then(
    () => activeWrites.delete(write),
    () => activeWrites.delete(write),
  )
  return write
}

export function hasPendingStorageWrites() {
  return (
    scheduledFlushes.size > 0 || activeWrites.size > 0 || hasQueuedWrites() || hasUnsavedChanges()
  )
}

/** Flush scheduled component saves and shared store writes until the queues settle. */
export async function flushStorageWrites() {
  do {
    while (scheduledFlushes.size || activeWrites.size) {
      for (const flush of [...scheduledFlushes]) flush()
      const writes = [...activeWrites]
      if (writes.length) await Promise.allSettled(writes)
    }
    await drainWrites()
  } while (scheduledFlushes.size || activeWrites.size || hasQueuedWrites())
}
