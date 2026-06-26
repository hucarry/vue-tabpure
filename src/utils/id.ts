let fallbackCounter = 0

export function createUniqueId(prefix: string) {
  const randomId =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${(fallbackCounter += 1).toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 10)}`

  return `${prefix}_${randomId}`
}
