import { readFileSync, readdirSync } from 'node:fs'
import { relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const sourceRoot = resolve(root, 'src')
const rules = [
  {
    label: 'localStorage API',
    owner: 'src/utils/storageAdapter.ts',
    pattern:
      /\b(?:window\s*\.\s*)?localStorage\s*\.\s*(?:getItem|setItem|removeItem|key|clear|length)\b/g,
  },
  {
    label: 'sessionStorage API',
    owner: 'src/utils/storageAdapter.ts',
    pattern: /\b(?:window\s*\.\s*)?sessionStorage\s*\./g,
  },
  {
    label: 'IndexedDB API',
    owner: 'src/utils/widgetIndexedDb.ts',
    pattern: /\bindexedDB\s*\./g,
  },
  {
    label: 'extension storage API',
    owner: 'src/utils/storageAdapter.ts',
    pattern: /\b(?:chrome|chromeApi)\s*(?:\?\.|\.)\s*storage\b/g,
  },
  {
    label: 'browser storage estimate API',
    owner: 'src/utils/storageAdapter.ts',
    pattern: /\bnavigator\s*\.\s*storage\b/g,
  },
]

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.(?:ts|tsx|js|jsx|vue)$/.test(entry.name) ? [path] : []
  })
}

const violations = []
for (const file of sourceFiles(sourceRoot)) {
  const relativePath = relative(root, file).split(sep).join('/')
  if (relativePath.startsWith('src/__tests__/')) continue
  const contents = readFileSync(file, 'utf8')
  for (const rule of rules) {
    if (relativePath === rule.owner) continue
    rule.pattern.lastIndex = 0
    for (const match of contents.matchAll(rule.pattern)) {
      const line = contents.slice(0, match.index).split('\n').length
      violations.push(
        relativePath + ':' + line + ': direct ' + rule.label + ' access; use ' + rule.owner,
      )
    }
  }
}

if (violations.length) {
  console.error(violations.join('\n'))
  process.exitCode = 1
} else {
  console.log('Storage platform API boundaries are respected.')
}
