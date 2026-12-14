import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { JSDOM } from 'jsdom'

const root = resolve('dist')
const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8'))
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
assert.equal(manifest.manifest_version, 3)
assert.equal(manifest.version, pkg.version)
assert.equal(manifest.chrome_url_overrides?.newtab, 'index.html')
const { document } = new JSDOM(readFileSync(resolve(root, 'index.html'), 'utf8')).window
assert.equal(document.title, manifest.name)
assert.ok(document.querySelector('#app'))
assert.ok(document.querySelector('script[type="module"][src]'))
assert.ok(document.querySelector('script[src="./theme-init.js"]'))
for (const el of document.querySelectorAll('script,link[href]')) {
  const url = el.getAttribute('src') ?? el.getAttribute('href')
  assert.ok(url?.startsWith('./'), `Expected a local resource: ${el.outerHTML}`)
  const file = resolve(root, url)
  assert.ok(
    file.startsWith(root + sep) && statSync(file).isFile() && statSync(file).size > 0,
    `Invalid asset: ${file}`,
  )
}
for (const file of readdirSync(root, { recursive: true })) {
  assert.doesNotMatch(file, /\.map$/i)
  if (file.endsWith('.js'))
    assert.doesNotMatch(
      readFileSync(resolve(root, file), 'utf8'),
      /\/\/# sourceMappingURL=data:/,
      `Inline sourcemap: ${file}`,
    )
}
console.log(`Verified ${manifest.name} ${manifest.version} extension entry and assets`)
