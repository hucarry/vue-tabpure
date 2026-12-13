import { createUniqueId } from './id'
import { mergeChanges, same } from './storageCoordinator'
import type { NoteEntry } from '../widgets/notes/types'

// Keep an editable copy when two pages changed the same text or one purged it.
export function mergeNotes(base: NoteEntry[], local: NoteEntry[], remote: NoteEntry[]) {
  const merged = mergeChanges(base, local, remote) as NoteEntry[]
  const before = new Map(base.map((n) => [n.id, n]))
  const theirs = new Map(remote.map((n) => [n.id, n]))
  const ours = new Map(local.map((n) => [n.id, n]))
  const text = (n?: NoteEntry) => n && [n.title, n.content, n.deletedAt]
  for (const id of new Set([...ours.keys(), ...theirs.keys()])) {
    const a = ours.get(id),
      b = theirs.get(id),
      old = before.get(id)
    if (same(text(a), text(b)) || same(text(old), text(a)) || same(text(old), text(b))) continue
    const copy = !a || a.deletedAt !== undefined ? b : !b || b.deletedAt !== undefined ? a : b
    if (copy)
      merged.push({
        ...copy,
        id: createUniqueId('note'),
        title: `${copy.title}（冲突副本）`,
        deletedAt: undefined,
      })
  }
  return merged
}
