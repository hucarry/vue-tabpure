import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const extension = resolve('dist')
const profile = await mkdtemp(join(tmpdir(), 'tabpure-e2e-'))
const errors = []
async function openTab(context) {
  const page = await context.newPage()
  await page.goto('chrome://newtab/')
  await page.locator('.office-grid-item').first().waitFor()
  assert.match(page.url(), /^chrome-extension:\/\//)
  return page
}
async function exercise(restart) {
  const context = await chromium.launchPersistentContext(profile, {
    channel: process.env.TABPURE_BROWSER || 'chromium',
    executablePath: process.env.TABPURE_BROWSER_PATH,
    headless: true,
    viewport: { width: 1920, height: 1080 },
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  })
  try {
    context.setDefaultTimeout(10000)
    context.on('weberror', (event) => errors.push(event.error().message))
    await context.route(/^https?:/, (route) => route.abort())
    const page = await openTab(context)
    const folder = page.getByRole('button', { name: 'TabPure test', exact: true })
    if (restart) {
      await page.evaluate(async () => {
        const mirror = await chrome.storage.local.get(['itab-stale', 'itab-sync-meta:itab-stale'])
        if (
          localStorage.getItem('itab-stale') !== null ||
          mirror['itab-stale'] !== undefined ||
          mirror['itab-sync-meta:itab-stale'] !== undefined
        )
          throw new Error('Stale data after restart')
      })
      await folder.click()
      assert.equal(await page.locator('.folder-row').count(), 2)
      await page.getByText('解散文件夹并保留网站').click()
      await page.locator('button[aria-label="Google"]').waitFor()
      await folder.waitFor({ state: 'detached' })
      return
    }
    const samples = []
    for (let i = 0; i < 5; i++) {
      await page.reload({ waitUntil: 'commit' })
      samples.push(
        await page.evaluate(async () => {
          while (!document.querySelector('.office-grid-item')) {
            if (performance.now() > 10000) throw new Error('Grid did not mount within 10s')
            await new Promise(requestAnimationFrame)
          }
          return Math.round(performance.now())
        }),
      )
    }
    console.log(
      'Grid ready after navigation (ms)',
      samples,
      'median',
      [...samples].sort((a, b) => a - b)[2],
    )
    await page.getByRole('button', { name: '快速搜索', exact: true }).click()
    const search = page.getByRole('combobox', { name: '搜索桌面' })
    await search.fill('Google')
    await page
      .getByRole('option', { name: /Google/i })
      .first()
      .waitFor()
    await search.press('Escape')
    await search.waitFor({ state: 'detached' })
    await page.keyboard.press('Control+Shift+k')
    await search.waitFor()
    await search.press('Escape')
    const other = await openTab(context)
    for (const tab of [page, other]) await tab.getByLabel('切换到 程序员 内容区').click()
    await other.setViewportSize({ width: 480, height: 900 })
    // Both home and search have Google. Wait for the incoming grid on each page.
    for (const tab of [other, page]) {
      await tab.locator('button[aria-label="Bing"]').waitFor()
      await tab.locator('.tab-slide-enter-active').waitFor({ state: 'detached' })
    }
    await page.bringToFront()
    await page.locator('button[aria-label="Google"]').click({ modifiers: ['Control'] })
    await page.locator('button[aria-label="Google"][aria-pressed="true"]').waitFor()
    const googleTile = page.locator('.office-grid-item:has(button[aria-label="Google"])')
    const width = await googleTile.evaluate((tile) => tile.offsetWidth)
    const waitForSize = (expanded) =>
      page.waitForFunction(
        ({ width, expanded }) => {
          const tile = document
            .querySelector('button[aria-label="Google"]')
            ?.closest('.office-grid-item')
          return tile && (expanded ? tile.offsetWidth > width : tile.offsetWidth === width)
        },
        { width, expanded },
      )
    await page.getByLabel('批量调整尺寸').selectOption('2x2')
    await waitForSize(true)
    await page.getByRole('button', { name: '撤销布局调整' }).click()
    await waitForSize(false)
    await page.keyboard.press('Control+Shift+z')
    await waitForSize(true)
    await page.keyboard.press('Control+z')
    await waitForSize(false)
    // Icons continuously wobble in selection mode.
    await page.locator('button[aria-label="百度"]').click({ force: true })
    await page.getByRole('button', { name: '新建文件夹', exact: true }).click()
    await page.getByLabel('文件夹名称').fill('TabPure test')
    await page.getByRole('button', { name: '创建', exact: true }).click()
    await folder.waitFor()
    await other.getByRole('button', { name: 'TabPure test', exact: true }).waitFor()
    await page.waitForFunction(async () =>
      (await chrome.storage.local.get('itab-links-by-tab'))['itab-links-by-tab']?.includes(
        'TabPure test',
      ),
    )
    await other.close()
    await page.getByRole('button', { name: '设置', exact: true }).click()
    await page.getByText('备份与恢复', { exact: true }).first().click()
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: '导出', exact: true }).click()
    const file = join(profile, 'restore.itablink')
    await (await download).saveAs(file)
    await page.evaluate(async () => {
      localStorage.setItem('itab-stale', 'old')
      await chrome.storage.local.set({
        'itab-stale': 'old',
        'itab-sync-meta:itab-stale': { updatedAt: 1 },
      })
    })
    const input = page.locator('input[accept*=".itablink"]')
    page.once('dialog', async (dialog) => {
      assert.equal(dialog.type(), 'confirm')
      await dialog.accept()
    })
    await Promise.all([page.waitForEvent('load'), input.setInputFiles(file)])
    await folder.waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('itab-stale')), null)
    const mirror = await page.evaluate(() =>
      chrome.storage.local.get(['itab-stale', 'itab-sync-meta:itab-stale']),
    )
    assert.equal(mirror['itab-stale'], undefined)
    assert.equal(mirror['itab-sync-meta:itab-stale'], undefined)
    console.log('Backup export and full restore local/mirror checks passed')
  } finally {
    await context.close()
  }
}
try {
  await exercise(false)
  await exercise(true)
  assert.deepEqual(errors, [])
  console.log('Extension folder, cross-tab sync, mirror and restart checks passed')
} finally {
  await rm(profile, { recursive: true, force: true, maxRetries: 3 })
}
