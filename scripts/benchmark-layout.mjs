import { performance } from 'node:perf_hooks'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { transform } from 'esbuild'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const comparisonRef = process.env.TABPURE_LAYOUT_BASE || 'HEAD'
const repositoryRoot = fileURLToPath(new URL('../', import.meta.url))
const gitOptions = { cwd: repositoryRoot, encoding: 'utf8' }
const baselineCommit = execFileSync('git', ['rev-parse', comparisonRef], gitOptions).trim()
const previousSource = execFileSync(
  'git',
  ['show', baselineCommit + ':src/utils/layout.ts'],
  gitOptions,
)
const source = await readFile(new URL('../src/utils/layout.ts', import.meta.url), 'utf8')
const benchmarkDir = await mkdtemp(join(tmpdir(), 'tabpure-layout-benchmark-'))
const previousPath = join(benchmarkDir, 'previous-layout.mjs')
const currentPath = join(benchmarkDir, 'current-layout.mjs')
// Compile both builds with the same settings and support the declared Node 20+
// runtime, which cannot import TypeScript directly without an extra loader.
await writeFile(previousPath, (await transform(previousSource, { loader: 'ts' })).code)
await writeFile(currentPath, (await transform(source, { loader: 'ts' })).code)
const previousGenerateLayout = (await import(pathToFileURL(previousPath).href)).generateLayout
const { generateLayout } = await import(pathToFileURL(currentPath).href)

const links = Array.from({ length: 500 }, (_, index) => ({
  id: 'benchmark-' + index,
  label: 'Site ' + index,
  url: 'https://example.test/' + index,
  className: 'icon-image',
}))
const widgets = Array.from({ length: 12 }, (_, index) => ({
  id: 'component:todo',
  instanceId: 'component:todo#bench-' + index,
  w: 2,
  h: 2,
}))
const baselinePrevious = previousGenerateLayout(links.slice(0, -1), 12, widgets)
assert.deepEqual(
  generateLayout(links, 12, widgets, baselinePrevious),
  previousGenerateLayout(links, 12, widgets, baselinePrevious),
  'Both builds must produce the same layout for the benchmark input',
)

function measureSample(run) {
  for (let warmup = 0; warmup < 100; warmup++) run()
  const started = performance.now()
  for (let iteration = 0; iteration < 100; iteration++) run()
  return (performance.now() - started) / 100
}
try {
  const previousRuns = []
  const optimizedRuns = []
  // Interleave old and new builds in the same process to reduce warm-up and
  // thermal drift bias. Alternate run order so neither build always runs first.
  // Report medians and P95 across repeated round samples.
  for (let round = 0; round < 25; round++) {
    const runOld = () => previousGenerateLayout(links, 12, widgets, baselinePrevious)
    const runNew = () => generateLayout(links, 12, widgets, baselinePrevious)
    const runs = round % 2 === 0 ? [runOld, runNew] : [runNew, runOld]
    const samples = runs.map(measureSample)
    const oldSample = round % 2 === 0 ? samples[0] : samples[1]
    const newSample = round % 2 === 0 ? samples[1] : samples[0]
    previousRuns.push(oldSample)
    optimizedRuns.push(newSample)
  }
  const summarize = (samples) => {
    const sorted = [...samples].sort((a, b) => a - b)
    return {
      medianMs: Number(sorted[12].toFixed(3)),
      p95Ms: Number(sorted[23].toFixed(3)),
      minMs: Number(sorted[0].toFixed(3)),
      maxMs: Number(sorted.at(-1).toFixed(3)),
    }
  }
  const baseline = summarize(previousRuns)
  const optimized = summarize(optimizedRuns)
  console.log(
    JSON.stringify(
      {
        scenario: 'reconcile 500 sites and 12 widgets after adding a site',
        metric: 'milliseconds per call averaged over each 100-call round; not UI latency',
        runOrder: 'alternating baseline-first and optimized-first rounds',
        warmupsPerSample: 100,
        iterationsPerRound: 100,
        rounds: 25,
        baselineCommit,
        comparisonRef,
        baseline,
        optimized,
        medianChangePercent: Number(
          ((optimized.medianMs / baseline.medianMs - 1) * 100).toFixed(1),
        ),
        baselineSourceSha256: createHash('sha256').update(previousSource).digest('hex'),
        sourceSha256: createHash('sha256').update(source).digest('hex'),
        node: process.version,
      },
      null,
      2,
    ),
  )
} finally {
  await rm(benchmarkDir, { recursive: true, force: true })
}
