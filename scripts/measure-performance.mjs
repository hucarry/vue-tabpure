import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { arch, cpus, platform, release, tmpdir, totalmem } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { scenarios, seedScenario } from './performance-fixtures.mjs'

const args = process.argv.slice(2)
const option = (name, fallback) =>
  args.find((value) => value.startsWith('--' + name + '='))?.slice(name.length + 3) ?? fallback
const debug = args.includes('--debug') || process.env.TABPURE_PERF_DEBUG === '1'
const samples = Number(option('samples', process.env.TABPURE_PERF_SAMPLES ?? '20'))
if (!Number.isInteger(samples) || samples < (debug ? 2 : 20))
  throw new Error('Use at least 20 samples, or explicitly use --debug --samples=2 for a smoke run')
const requestedScenarios = option(
  'scenarios',
  process.env.TABPURE_PERF_SCENARIOS ?? 'default,desktop,widgets',
).split(',')
for (const id of requestedScenarios) assert.ok(scenarios[id], 'Unknown performance scenario: ' + id)
const output = resolve(
  option('output', process.env.TABPURE_PERF_OUTPUT ?? 'node_modules/.tmp/performance-report.json'),
)
const extension = resolve(process.env.TABPURE_DIST_DIR || 'dist')
const viewport = { width: 1920, height: 1080 }
const timeoutMs = 20000
const round = (value) => Math.round(value * 100) / 100

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', windowsHide: true }).trim()
}

async function listFiles(root) {
  const entries = await readdir(root, { withFileTypes: true })
  return (
    await Promise.all(
      entries.map(async (entry) => {
        const path = join(root, entry.name)
        return entry.isDirectory() ? listFiles(path) : [path]
      }),
    )
  )
    .flat()
    .sort()
}

async function digestFiles(files) {
  const hash = createHash('sha256')
  for (const path of files)
    hash
      .update(relative(process.cwd(), path).replaceAll('\\', '/'))
      .update('\0')
      .update(await readFile(path))
      .update('\0')
  return hash.digest('hex')
}

async function sourceDigest() {
  return digestFiles(
    [
      ...(await listFiles('src')),
      ...(await listFiles('public')),
      'package.json',
      'package-lock.json',
      'vite.config.ts',
      'index.html',
      'vite-plugin-remove-console.ts',
      'scripts/measure-performance.mjs',
      'scripts/performance-fixtures.mjs',
    ].sort(),
  )
}

function summarize(values) {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b)
  if (!sorted.length) return null
  const percentile = (value) =>
    sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * value) - 1)]
  return {
    count: sorted.length,
    median: round(percentile(0.5)),
    p95: round(percentile(0.95)),
    min: round(sorted[0]),
    max: round(sorted.at(-1)),
  }
}

function summarizeStarts(records) {
  return Object.fromEntries(
    [
      'gridPresentMs',
      'gridPaintOpportunityMs',
      'bootstrapMs',
      'startupMarkMs',
      'hydrationMs',
      'iconMigrationMs',
      'mountMs',
      'longTaskCount',
      'longTaskTotalMs',
      'largestLongTaskMs',
      'jsHeapUsedBytes',
    ].map((key) => [key, summarize(records.map((record) => record[key]))]),
  )
}

async function observePage(context) {
  await context.addInitScript(() => {
    globalThis.__tabpurePerf = { longTasks: [], observer: null }
    if (PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
      const observer = new PerformanceObserver((list) => {
        globalThis.__tabpurePerf.longTasks.push(
          ...list.getEntries().map((entry) => ({
            startTime: entry.startTime,
            duration: entry.duration,
            name: entry.name,
          })),
        )
      })
      observer.observe({ type: 'longtask', buffered: true })
      globalThis.__tabpurePerf.observer = observer
    }
  })
}

async function collectStart(page) {
  return page.evaluate(async (timeout) => {
    const pause = () => new Promise(requestAnimationFrame)
    while (
      !document.querySelector('.office-grid-item') ||
      !performance.getEntriesByName('tabpure:bootstrap').length
    ) {
      if (performance.now() > timeout)
        throw new Error('Grid/bootstrap did not mount within deadline')
      await pause()
    }
    const gridPresentMs = performance.now()
    await pause()
    await pause()
    const gridPaintOpportunityMs = performance.now()
    const mark = (name) => performance.getEntriesByName(name).at(-1)?.startTime ?? null
    const elapsed = (start, end) =>
      mark(start) !== null && mark(end) !== null ? mark(end) - mark(start) : null
    const observed = globalThis.__tabpurePerf
    if (observed?.observer)
      observed.longTasks.push(
        ...observed.observer.takeRecords().map((entry) => ({
          startTime: entry.startTime,
          duration: entry.duration,
          name: entry.name,
        })),
      )
    const longTasks =
      observed?.longTasks.filter((entry) => entry.startTime <= gridPaintOpportunityMs) ?? []
    return {
      gridPresentMs,
      gridPaintOpportunityMs,
      bootstrapMs: performance.getEntriesByName('tabpure:bootstrap').at(-1)?.duration ?? null,
      startupMarkMs: mark('tabpure:startup'),
      hydrationMs: elapsed('tabpure:startup', 'tabpure:hydrated'),
      iconMigrationMs: elapsed('tabpure:hydrated', 'tabpure:icons-ready'),
      mountMs: elapsed('tabpure:icons-ready', 'tabpure:mounted'),
      gridTiles: document.querySelectorAll('.office-grid-item').length,
      longTasksSupported: PerformanceObserver.supportedEntryTypes?.includes('longtask') ?? false,
      longTasks,
      longTaskCount: longTasks.length,
      longTaskTotalMs: longTasks.reduce((sum, entry) => sum + entry.duration, 0),
      largestLongTaskMs: Math.max(0, ...longTasks.map((entry) => entry.duration)),
      jsHeapUsedBytes: performance.memory?.usedJSHeapSize ?? null,
      paintEntries: performance
        .getEntriesByType('paint')
        .map((entry) => ({ name: entry.name, startTime: entry.startTime })),
    }
  }, timeoutMs)
}

async function waitForPageToSettle(page) {
  await page.evaluate(async () => {
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    await Promise.allSettled(
      Array.from(
        document.querySelectorAll('.tab-slide-enter-active,.tab-slide-leave-active'),
      ).flatMap((node) => node.getAnimations().map((animation) => animation.finished)),
    )
  })
}

async function interaction(page, action, ready) {
  return page.evaluate(
    async ({ action, ready, timeout }) => {
      const start = performance.now()
      const pause = () => new Promise(requestAnimationFrame)
      const findButton = (name) =>
        Array.from(document.querySelectorAll('button')).find(
          (node) => node.getAttribute('aria-label') === name,
        )
      if (action === 'search') findButton('快速搜索')?.click()
      if (action === 'manager') findButton('桌面管理与快捷键')?.click()
      if (action === 'channel') document.querySelector('[data-desktop-channel="search"]')?.click()
      while (!document.querySelector(ready)) {
        if (performance.now() - start > timeout) throw new Error('Timed out waiting for ' + action)
        await pause()
      }
      await pause()
      await pause()
      const end = performance.now()
      const observed = globalThis.__tabpurePerf
      if (observed?.observer)
        observed.longTasks.push(
          ...observed.observer.takeRecords().map((entry) => ({
            startTime: entry.startTime,
            duration: entry.duration,
            name: entry.name,
          })),
        )
      return {
        durationMs: end - start,
        longTasks:
          observed?.longTasks.filter(
            (entry) => entry.startTime >= start && entry.startTime <= end,
          ) ?? [],
      }
    },
    { action, ready, timeout: timeoutMs },
  )
}

async function dismissSearch(page) {
  const mask = page.locator('[data-desktop-search]')
  if (!(await mask.count())) return
  await page.keyboard.press('Escape')
  // The measured click is synthetic, so focus restoration can race the next
  // interaction. Close the mask itself if Escape did not remove it, and wait
  // until no search overlay can intercept subsequent real pointer actions.
  await page.evaluate(() => {
    document
      .querySelector('[data-desktop-search]')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
  await mask.waitFor({ state: 'detached' })
}

async function measureSearchFilter(page) {
  return page.evaluate(async (timeout) => {
    const input = document.querySelector('input[aria-label="搜索桌面"]')
    const list = document.querySelector('#quick-results')
    if (!(input instanceof HTMLInputElement) || !list)
      throw new Error('Quick search controls are missing')
    const initialCount = list.querySelectorAll('[role="option"]').length
    const start = performance.now()
    input.value = 'github'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    while (list.querySelectorAll('[role="option"]').length === initialCount) {
      if (performance.now() - start > timeout)
        throw new Error('Quick search query did not update the results')
      await new Promise(requestAnimationFrame)
    }
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    const end = performance.now()
    const observed = globalThis.__tabpurePerf
    if (observed?.observer)
      observed.longTasks.push(
        ...observed.observer.takeRecords().map((entry) => ({
          startTime: entry.startTime,
          duration: entry.duration,
          name: entry.name,
        })),
      )
    return {
      durationMs: end - start,
      longTasks:
        observed?.longTasks.filter((entry) => entry.startTime >= start && entry.startTime <= end) ??
        [],
    }
  }, timeoutMs)
}

async function collectInteractions(page, scenarioId) {
  const welcome = page.getByRole('dialog', { name: 'TabPure 使用引导' })
  if (await welcome.count()) {
    await page.keyboard.press('Escape')
    await welcome.waitFor({ state: 'detached' })
  }
  const search = await interaction(page, 'search', '[role="combobox"][aria-label="搜索桌面"]')
  const searchFilter = await measureSearchFilter(page)
  await dismissSearch(page)
  const manager = await interaction(
    page,
    'manager',
    '[role="dialog"][aria-label="桌面管理与快捷键"]',
  )
  await page.getByRole('button', { name: '关闭桌面管理' }).click()
  await page
    .getByRole('dialog', { name: '桌面管理与快捷键', exact: true })
    .waitFor({ state: 'detached' })
  await dismissSearch(page)
  const channel = await interaction(
    page,
    'channel',
    '[data-desktop-channel="search"][aria-selected="true"]',
  )
  await waitForPageToSettle(page)
  const notesReady =
    scenarioId === 'widgets'
      ? await page.evaluate(async (timeout) => {
          const start = performance.now()
          while (
            document.querySelectorAll('.note-widget').length < 2 ||
            Array.from(document.querySelectorAll('.note-widget')).some(
              (node) => !node.textContent.includes('50 条'),
            )
          ) {
            if (performance.now() - start > timeout)
              throw new Error('Fixture notes did not hydrate')
            await new Promise(requestAnimationFrame)
          }
          return performance.now() - start
        }, timeoutMs)
      : null
  await dismissSearch(page)
  await page.locator('[data-desktop-channel="office"]').click()
  await waitForPageToSettle(page)
  const batchMove = await page.evaluate(async (timeout) => {
    const pause = () => new Promise(requestAnimationFrame)
    const candidates = Array.from(
      document.querySelectorAll(
        '.office-grid-item[data-desktop-item^="app:"]:not([data-desktop-item="app:add"])',
      ),
    ).slice(0, 10)
    const ids = candidates.map((node) => node.getAttribute('data-desktop-item'))
    for (const node of candidates)
      node
        .querySelector('.app-link')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }))
    await pause()
    const select = document.querySelector('select[aria-label="移动到频道"]')
    if (!select || select.disabled || !ids.length)
      throw new Error('Batch move did not enter selection mode')
    const start = performance.now()
    select.value = 'search'
    select.dispatchEvent(new Event('change', { bubbles: true }))
    while (
      ids.some((id) =>
        Array.from(document.querySelectorAll('[data-desktop-item]')).some(
          (node) => node.getAttribute('data-desktop-item') === id,
        ),
      )
    ) {
      if (performance.now() - start > timeout) throw new Error('Batch move did not update the grid')
      await pause()
    }
    await pause()
    await pause()
    const end = performance.now()
    const observed = globalThis.__tabpurePerf
    if (observed?.observer)
      observed.longTasks.push(
        ...observed.observer.takeRecords().map((entry) => ({
          startTime: entry.startTime,
          duration: entry.duration,
          name: entry.name,
        })),
      )
    return {
      durationMs: end - start,
      movedTiles: ids.length,
      longTasks:
        observed?.longTasks.filter((entry) => entry.startTime >= start && entry.startTime <= end) ??
        [],
    }
  }, timeoutMs)
  return {
    search,
    searchFilter,
    manager,
    channel,
    notesHydrationAfterSwitchMs: notesReady,
    batchMove,
  }
}

function summarizeInteractions(records) {
  return Object.fromEntries(
    ['search', 'searchFilter', 'manager', 'channel', 'batchMove'].map((key) => [
      key,
      {
        durationMs: summarize(records.map((record) => record[key].durationMs)),
        longTaskCount: summarize(records.map((record) => record[key].longTasks.length)),
        longTaskTotalMs: summarize(
          records.map((record) =>
            record[key].longTasks.reduce((sum, entry) => sum + entry.duration, 0),
          ),
        ),
      },
    ]),
  )
}

const sourceSha256 = await sourceDigest()
const distFiles = await listFiles(extension)
const compressedBytes = { js: 0, css: 0 }
for (const path of distFiles) {
  if (path.endsWith('.js')) compressedBytes.js += gzipSync(await readFile(path)).byteLength
  if (path.endsWith('.css')) compressedBytes.css += gzipSync(await readFile(path)).byteLength
}
const report = {
  schemaVersion: 1,
  startedAt: new Date().toISOString(),
  debug,
  samplesPerMode: samples,
  environment: {
    node: process.version,
    os: {
      platform: platform(),
      release: release(),
      arch: arch(),
      cpu: cpus()[0]?.model,
      logicalCpus: cpus().length,
      totalMemoryBytes: totalmem(),
    },
    viewport,
    head: git('rev-parse', 'HEAD'),
    gitStatus: git('status', '--short'),
    sourceSha256,
    distSha256: await digestFiles(distFiles),
    browserVersion: null,
    channel: process.env.TABPURE_BROWSER || 'chromium',
    executablePath: process.env.TABPURE_BROWSER_PATH ?? null,
  },
  method: {
    network:
      'All external HTTP/HTTPS requests are aborted; local extension assets remain available.',
    freshConfigStart:
      'Each sample navigates to the extension manifest resource, clears application localStorage, chrome.storage.local and widget IndexedDB, seeds only the specified fixture, then opens index.html. Browser process and code caches are warm; this is not a cold browser launch.',
    warmReload:
      'Reload index.html immediately after the fresh-config sample, retaining generated layouts, extension mirrors and widget data. Interactions run after the warm reload and before the next fresh-config reset.',
    isolation:
      'Each scenario uses its own temporary browser profile and one page; the profile is removed after the scenario.',
    gridPaintOpportunity:
      'Navigation performance.now() when grid DOM and bootstrap marks are present, plus two requestAnimationFrame callbacks. It is a paint opportunity proxy, not a verified FCP/LCP metric.',
    channel:
      'Click search channel; wait for active navigation state and two animation frames. Tab transition settling and notes hydration are recorded separately where applicable.',
    interactions:
      'Browser-side DOM button clicks and native change events are timed until target DOM plus two animation frames. These omit Playwright transport/actionability latency and pointer travel. Batch move transfers ten top-level office tiles to search in the disposable fixture.',
    memory:
      'performance.memory.usedJSHeapSize when available; renderer JS heap only, no forced garbage collection, not browser/process memory.',
    unmeasured: [
      'Cold browser/device startup',
      'Real network wallpaper/icon latency',
      'Pointer drag latency (covered by functional extension tests)',
      'GPU/compositor and full process memory',
    ],
  },
  compressedBytes,
  scenarios: {},
}

for (const scenarioId of requestedScenarios) {
  const profile = await mkdtemp(join(tmpdir(), 'tabpure-perf-' + scenarioId + '-'))
  let context
  const results = {
    description: scenarios[scenarioId].description,
    freshConfig: [],
    warmReload: [],
    interactions: [],
  }
  try {
    context = await chromium.launchPersistentContext(profile, {
      channel: process.env.TABPURE_BROWSER || 'chromium',
      executablePath: process.env.TABPURE_BROWSER_PATH,
      headless: true,
      viewport,
      args: ['--disable-extensions-except=' + extension, '--load-extension=' + extension],
    })
    context.setDefaultTimeout(timeoutMs)
    report.environment.browserVersion = context.browser()?.version() ?? 'unavailable'
    await context.route(/^https?:/, (route) => route.abort())
    await observePage(context)
    const page = await context.newPage()
    for (const other of context.pages()) if (other !== page) await other.close()
    const pageErrors = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    await page.goto('chrome://newtab/', { waitUntil: 'commit' })
    await page.locator('.office-grid-item').first().waitFor()
    assert.match(page.url(), /^chrome-extension:\/\//)
    const indexUrl = page.url()
    const manifestUrl = new URL('./manifest.json', indexUrl).href
    for (let index = 0; index < samples; index += 1) {
      await page.goto(manifestUrl, { waitUntil: 'load' })
      await seedScenario(page, scenarioId)
      await page.goto(indexUrl, { waitUntil: 'commit' })
      results.freshConfig.push({ sample: index + 1, ...(await collectStart(page)) })
      await page.reload({ waitUntil: 'commit' })
      results.warmReload.push({ sample: index + 1, ...(await collectStart(page)) })
      results.interactions.push({
        sample: index + 1,
        ...(await collectInteractions(page, scenarioId)),
      })
      if ((index + 1) % 5 === 0 || index === samples - 1)
        console.error(
          '[performance] ' + scenarioId + ': ' + (index + 1) + '/' + samples + ' pairs complete',
        )
    }
    assert.deepEqual(pageErrors, [], 'Browser page errors invalidate the performance run')
    results.summary = {
      freshConfig: summarizeStarts(results.freshConfig),
      warmReload: summarizeStarts(results.warmReload),
      interactions: summarizeInteractions(results.interactions),
      notesHydrationAfterSwitchMs: summarize(
        results.interactions.map((record) => record.notesHydrationAfterSwitchMs),
      ),
    }
    report.scenarios[scenarioId] = results
  } finally {
    if (context) await context.close()
    await rm(profile, { recursive: true, force: true, maxRetries: 3 })
  }
}
report.completedAt = new Date().toISOString()
report.environment.sourceSha256AfterRun = await sourceDigest()
report.environment.sourceChangedDuringRun = report.environment.sourceSha256AfterRun !== sourceSha256
await mkdir(dirname(output), { recursive: true })
await writeFile(output, JSON.stringify(report, null, 2) + '\n')
console.log(
  JSON.stringify(
    {
      output,
      debug,
      samplesPerMode: samples,
      environment: report.environment,
      compressedBytes,
      scenarios: Object.fromEntries(
        Object.entries(report.scenarios).map(([key, result]) => [key, result.summary]),
      ),
    },
    null,
    2,
  ),
)
