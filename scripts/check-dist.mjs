import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
import { JSDOM } from 'jsdom'

const root = resolve(process.env.TABPURE_DIST_DIR || 'dist')
const sourceManifest = JSON.parse(readFileSync('public/manifest.json', 'utf8'))
const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8'))
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
assert.equal(manifest.manifest_version, 3)
assert.equal(manifest.version, pkg.version)
assert.equal(manifest.chrome_url_overrides?.newtab, 'index.html')
assert.deepEqual(
  manifest.permissions,
  sourceManifest.permissions,
  'Unexpected extension permissions',
)
assert.deepEqual(
  manifest.host_permissions,
  sourceManifest.host_permissions,
  'Unexpected required host permissions',
)
assert.deepEqual(
  manifest.optional_host_permissions,
  sourceManifest.optional_host_permissions,
  'Unexpected optional host permissions',
)
for (const permission of manifest.permissions ?? [])
  assert.ok(['storage'].includes(permission), `Review unexpected permission: ${permission}`)
for (const permission of manifest.host_permissions ?? [])
  assert.match(
    permission,
    /^https:\/\/[a-z0-9.*-]+\/\*$/,
    `Invalid required host permission: ${permission}`,
  )
for (const permission of manifest.optional_host_permissions ?? [])
  assert.match(
    permission,
    /^https?:\/\/(?:\*|[a-z0-9.*-]+)\/\*$/,
    `Invalid optional host permission: ${permission}`,
  )
assert.ok(
  manifest.optional_host_permissions?.includes('https://*/*') &&
    manifest.optional_host_permissions?.includes('http://*/*'),
  'Broad optional hosts support user-configured WebDAV, network nodes, and website icons; review before changing',
)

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
const files = readdirSync(root, { recursive: true })
const compressedBytes = { js: 0, css: 0 }
for (const file of files) {
  if (!file.endsWith('.js') && !file.endsWith('.css')) continue
  const kind = file.endsWith('.js') ? 'js' : 'css'
  compressedBytes[kind] += gzipSync(readFileSync(resolve(root, file))).byteLength
}
assert.ok(
  compressedBytes.js <= 380 * 1024,
  'JavaScript gzip output exceeds 380 KiB: ' + compressedBytes.js + ' bytes',
)
assert.ok(
  compressedBytes.css <= 110 * 1024,
  'CSS gzip output exceeds 110 KiB: ' + compressedBytes.css + ' bytes',
)
console.log(
  'Asset budget: JS gzip ' +
    Math.round(compressedBytes.js / 1024) +
    ' / 380 KiB; CSS gzip ' +
    Math.round(compressedBytes.css / 1024) +
    ' / 110 KiB',
)
for (const file of files) {
  const normalized = file.replaceAll('\\', '/')
  assert.doesNotMatch(
    normalized,
    /(?:^|\/)(?:\.env(?:\.|$)|\.npmrc$|credentials?\.json$|secrets?\.json$|service-account\.json$|id_(?:rsa|ed25519)$|[^/]*\.(?:pem|key|p12|pfx|crx|zip|map))$/i,
    `Sensitive or non-release file in dist: ${file}`,
  )
  const absolute = resolve(root, file)
  if (!statSync(absolute).isFile()) continue
  if (file.endsWith('.js') || file.endsWith('.css'))
    assert.doesNotMatch(
      readFileSync(absolute, 'utf8'),
      /sourceMappingURL=/,
      `Unexpected source map reference: ${file}`,
    )
}
console.log(
  `Verified ${manifest.name} ${manifest.version} extension entry, permissions, and assets`,
)
