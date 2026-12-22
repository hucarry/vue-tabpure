import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fullNames = new Set(
  gunzipSync(readFileSync(resolve(root, 'scripts/material-icon-ligatures.txt.gz')))
    .toString('utf8')
    .split(/\r?\n/)
    .filter(Boolean),
)
const namesSource = readFileSync(resolve(root, 'src/data/materialIconNames.ts'), 'utf8')
const subsetNames = new Set(
  Array.from(
    namesSource.matchAll(/^\s+'([a-z][a-z0-9]*(?:_[a-z0-9]+)*)',?\s*$/gm),
    (match) => match[1],
  ),
)
const sourceRoot = resolve(root, 'src')
const tokenPattern = /(?<![\w])([a-z][a-z0-9]*(?:_[a-z0-9]+)*)(?![\w])/g

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.(?:ts|tsx|js|jsx|vue|json)$/.test(entry.name) ? [path] : []
  })
}

const missing = new Set()
for (const file of sourceFiles(sourceRoot)) {
  const source = readFileSync(file, 'utf8')
  for (const [, token] of source.matchAll(tokenPattern))
    if (fullNames.has(token) && !subsetNames.has(token)) missing.add(token)
}
assert.equal(missing.size, 0, 'Material Icons missing from subset: ' + [...missing].join(', '))
assert.ok(subsetNames.size > 300, 'Icon subset unexpectedly small')
for (const name of subsetNames) assert.ok(fullNames.has(name), 'Unknown Material Icon: ' + name)
const font = resolve(root, 'src/assets/material-icons-subset.woff2')
assert.ok(statSync(font).size < 30 * 1024, 'Material Icons subset exceeds 30 KiB')
console.log(`Verified ${subsetNames.size} Material Icons in ${statSync(font).size} bytes.`)
