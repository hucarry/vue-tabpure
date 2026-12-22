import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const extension = resolve(process.env.TABPURE_DIST_DIR || 'dist')
const profile = await mkdtemp(join(tmpdir(), 'tabpure-e2e-'))
const errors = []
async function openTab(context) {
  const page = await context.newPage()
  await page.goto('chrome://newtab/')
  await page.locator('.office-grid-item').first().waitFor()
  assert.match(page.url(), /^chrome-extension:\/\//)
  assert.equal(
    await page.evaluate(async () =>
      (await document.fonts.load('16px "Material Icons"', 'search')).some(
        (font) => font.status === 'loaded',
      ),
    ),
    true,
    'Material Icons subset should load from the extension package',
  )
  return page
}
async function checkDesktopDrag(page, folders = false) {
  const tile = (id) => page.locator('[data-desktop-item="app:' + id + '"]')
  const point = async (id, fraction = 0.5) => {
    const box = await tile(id).locator('.app-icon').boundingBox()
    return [box.x + box.width * fraction, box.y + box.height * (folders ? 0.5 : 0.1)]
  }
  const position = (id) =>
    tile(id).evaluate((el) => JSON.stringify([el.style.gridColumn, el.style.gridRow]))
  async function drag(from, to, fraction) {
    await page
      .locator('.office-grid-item')
      .evaluateAll((nodes) =>
        Promise.allSettled(nodes.flatMap((n) => n.getAnimations().map((a) => a.finished))),
      )
    const origin = await point(from)
    const end = await point(to, fraction)
    await page.mouse.move(...origin)
    await page.mouse.down()
    await page.mouse.move(...end, { steps: 8 })
    await page.locator('.lifted .drag-label').waitFor()
  }
  if (folders) {
    await tile('github')
      .locator('.app-link')
      .click({ modifiers: ['Control'] })
    await page.getByRole('button', { name: '紧凑排列', exact: true }).click()
    await page.keyboard.press('Escape')
    const anchor = await position('bilibili')
    await drag('github', 'bilibili')
    await tile('bilibili').locator('..').locator('[data-folder-drop-active]').waitFor()
    await page.mouse.up()
    const created = page.locator('[data-desktop-item]:has(.folder-preview)').first()
    await created.waitFor()
    const id = (await created.getAttribute('data-desktop-item')).slice(4)
    assert.equal(await position(id), anchor)
    await drag('zhihu', id)
    await page.getByText('移入文件夹', { exact: true }).waitFor()
    await page.mouse.up()
    await page.waitForFunction(
      (id) =>
        JSON.parse(localStorage.getItem('itab-links-by-tab')).favorite.find((l) => l.id === id)
          ?.children?.length === 3,
      id,
    )
    await page.reload()
    await page.getByLabel('切换到 产品 内容区').click()
    await tile(id).locator('.folder-preview').waitFor()
    await tile(id).locator('.app-link').click()
    await page.locator('.ios-folder-item').nth(2).waitFor()
    assert.equal(await page.locator('.ios-folder-item').count(), 3)
    await page.keyboard.press('Escape')
    console.log('Dwell creation, folder placement, adding and reload passed')
    return
  }
  const before = await position('google')
  const target = await position('bing')
  assert.notEqual(before, target)
  await drag('google', 'bing')
  assert.equal(await page.locator('.drag-label').textContent(), '交换')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await position('google'), before)
  await drag('google', 'bing')
  await page.mouse.up()
  await page.waitForFunction(
    (value) =>
      JSON.stringify([
        document.querySelector('[data-desktop-item="app:google"]').style.gridColumn,
        document.querySelector('[data-desktop-item="app:google"]').style.gridRow,
      ]) === value,
    target,
  )
  assert.equal(await position('bing'), before)
  await tile('google')
    .locator('.app-link')
    .click({ modifiers: ['Control'] })
  await page.keyboard.press('Control+z')
  await page.waitForFunction(
    (value) =>
      JSON.stringify([
        document.querySelector('[data-desktop-item="app:google"]').style.gridColumn,
        document.querySelector('[data-desktop-item="app:google"]').style.gridRow,
      ]) === value,
    before,
  )
  await tile('baidu').locator('.app-link').click({ force: true })
  await drag('google', 'bing', 0.91)
  assert.match(await page.locator('.drag-label').textContent(), /2 项/)
  await page.mouse.up()
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Escape')
  console.log('Desktop drag cancellation, exchange, undo and group insertion passed')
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
      await page.getByLabel('切换到 程序员 内容区').click()
      await folder.click()
      assert.equal(await page.locator('.ios-folder-item').count(), 2)
      await page.getByRole('button', { name: '管理文件夹', exact: true }).click()
      await page.getByText('解散文件夹并保留网站').click()
      await page.locator('button[aria-label="Google"]').waitFor()
      await folder.waitFor({ state: 'detached' })
      await page.evaluate(() => localStorage.removeItem('tabpure:welcome:v1'))
      await page.reload()
      await page.getByLabel('切换到 程序员 内容区').click()
      await page.locator('button[aria-label="Google"]').waitFor()
      assert.equal(await page.getByRole('dialog', { name: 'TabPure 使用引导' }).count(), 0)
      // Import an old uncompressed ITBL container without a checksum.
      const header = Buffer.from(
        JSON.stringify({ app: 'iTabLink', version: 1, compressed: 'none', encrypted: false }),
      )
      const prefix = Buffer.from([73, 84, 66, 76, 1, 0, 0, 0, 0])
      prefix.writeUInt32BE(header.length, 5)
      const body = Buffer.from(
        JSON.stringify({
          version: 1,
          localStorage: {
            'itab-active-tab': '"office"',
            'itab-links-by-tab': JSON.stringify({
              office: [
                {
                  id: 'legacy',
                  label: 'Legacy site',
                  url: 'https://example.org/',
                  className: 'icon-image',
                },
              ],
            }),
          },
        }),
      )
      await page.getByRole('button', { name: '设置', exact: true }).click()
      await page.getByRole('button', { name: '备份与恢复', exact: true }).click()
      await page.locator('input[accept*=".itablink"]').setInputFiles({
        name: 'legacy.itablink',
        mimeType: 'application/octet-stream',
        buffer: Buffer.concat([prefix, header, body]),
      })
      await page.getByText(/旧版无摘要/).waitFor()
      page.once('dialog', (dialog) => dialog.accept())
      await Promise.all([
        page.waitForEvent('load'),
        page.getByRole('button', { name: '确认恢复' }).click(),
      ])
      await page.getByRole('button', { name: 'Legacy site', exact: true }).waitFor()
      assert.equal(await page.locator('.welcome').count(), 0)
      console.log('Upgrade and legacy v1 backup restore checks passed')
      return
    }
    const guide = page.getByRole('dialog', { name: 'TabPure 使用引导' })
    await guide.waitFor()
    await page.setViewportSize({ width: 390, height: 844 })

    await guide.getByRole('button', { name: '浅色' }).click()
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light')
    await guide.getByRole('button', { name: '下一步' }).click()
    await page.keyboard.press('Enter')
    await guide.getByRole('button', { name: '进入桌面' }).click()
    await page.reload()
    await page.locator('.office-grid-item').first().waitFor()
    assert.equal(await guide.count(), 0)
    await page.getByRole('button', { name: '设置本地资料', exact: true }).click()
    const profileDialog = page.getByRole('dialog', { name: 'TabPure 本地资料', exact: true })
    await profileDialog.waitFor()
    assert.equal(await profileDialog.locator('input[type="password"]').count(), 0)
    assert.equal(await profileDialog.getByText('网页登录演示', { exact: true }).count(), 0)
    assert.equal(await profileDialog.getByText('模拟扫码确认登录', { exact: true }).count(), 0)
    await profileDialog.getByRole('button', { name: '关闭登录弹窗' }).click()
    await profileDialog.waitFor({ state: 'detached' })
    console.log('Production profile exposes local settings only')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const [width, height, columns] of [
      [390, 844, 3],
      [640, 720, 4],
      [900, 720, 6],
      [1200, 800, 8],
      [1920, 1080, 12],
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForFunction(
        (cols) =>
          document.querySelector('.office-layout')?.style.getPropertyValue('--col-num').trim() ===
          String(cols),
        columns,
      )
      await page.evaluate(async () => {
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
        await Promise.allSettled(
          Array.from(document.querySelectorAll('.office-grid-item')).flatMap((tile) =>
            tile.getAnimations().map((animation) => animation.finished),
          ),
        )
      })
      const rect = await page.locator('.tab-stage').boundingBox()
      const labelClearance = await page.evaluate(() => {
        const nodes = Array.from(document.querySelectorAll('.office-grid-item'))
        const boxes = nodes.map((node) => node.getBoundingClientRect())
        return nodes.flatMap((node, index) => {
          const label = node
            .querySelector('.app-label,.widget-shell-label')
            ?.getBoundingClientRect()
          if (!label?.width) return []
          return boxes.flatMap((box, otherIndex) =>
            otherIndex !== index &&
            box.top > boxes[index].top + 1 &&
            box.right > label.left &&
            box.left < label.right &&
            box.top < label.bottom - 1
              ? [
                  {
                    label: node.querySelector('.app-label,.widget-shell-label')?.textContent,
                    other: nodes[otherIndex].querySelector('.app-label,.widget-shell-label')
                      ?.textContent,
                    labelRect: [label.x, label.y, label.width, label.height],
                    tileRect: [box.x, box.y, box.width, box.height],
                  },
                ]
              : [],
          )
        })
      })
      assert.deepEqual(labelClearance, [], `Labels overlap at ${width}`)

      assert.ok(
        rect &&
          rect.width > 0 &&
          rect.height > 0 &&
          rect.x >= 0 &&
          rect.x + rect.width <= width + 1,
      )
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      const geometry = await page.evaluate(() => {
        const grid = document.querySelector('.desktop-grid')
        const tile = grid?.querySelector('[data-desktop-item^="component:"]')
        const content = tile?.querySelector('.widget-shell')
        if (!grid || !tile || !content) return null
        const tileRect = tile.getBoundingClientRect()
        const contentRect = content.getBoundingClientRect()
        return {
          gridColumn: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
          tileWidth: tileRect.width,
          contentWidth: contentRect.width,
        }
      })
      assert.ok(geometry, `Expected an enabled widget at ${width}px`)
      assert.ok(geometry.tileWidth > 0 && geometry.contentWidth > 0)
      assert.ok(
        geometry.contentWidth <= geometry.tileWidth + 1,
        `Widget content exceeds its grid item at ${width}px: ${JSON.stringify(geometry)}`,
      )
      if (width === 390) {
        await page.getByRole('button', { name: '设置', exact: true }).click()
        const about = page.getByRole('button', { name: '关于', exact: true })
        await about.click()
        assert.equal(await about.getAttribute('aria-current'), 'page')
        await page.getByText('隐私说明', { exact: true }).click()
        await page.getByRole('heading', { name: '联网功能' }).waitFor()
        await page.getByRole('button', { name: '重新查看使用引导' }).click()
        await guide.waitFor()
        await page.keyboard.press('Escape')
        await guide.waitFor({ state: 'detached' })
      }
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    console.log('Welcome, privacy, keyboard and 3/4/6/8/12-column checks passed')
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
    async function openWidgetPicker() {
      await page.getByRole('button', { name: '添加图标', exact: true }).click()
      await page.getByRole('dialog', { name: '添加内容', exact: true }).waitFor()
      await page.getByRole('button', { name: '小组件', exact: true }).click()
      await page.locator('.widget-picker-tab').waitFor()
    }
    await openWidgetPicker()
    await page.getByLabel('小组件发布状态').selectOption('已发布')
    assert.equal(await page.locator('.widget-promo-card').count(), 30)
    const fishCard = page
      .locator('.widget-promo-card')
      .filter({ has: page.getByRole('heading', { name: '电子木鱼', exact: true }) })
    assert.equal(await fishCard.locator('.unreleased-badge').count(), 0)
    assert.equal(await page.getByLabel('启用实验性组件').isChecked(), false)
    assert.equal(
      await fishCard.getByRole('button', { name: '添加', exact: true }).isEnabled(),
      true,
    )
    await fishCard.locator('.left-arrow').click()
    await fishCard.getByRole('button', { name: '添加', exact: true }).click()
    const fishTile = page.locator('[data-desktop-item^="component:woodenfish#"]')
    await fishTile.scrollIntoViewIfNeeded()
    await fishTile.locator('.woodenfish-widget').waitFor()
    await fishTile.click({ button: 'right' })
    await page.getByRole('button', { name: '小组件设置', exact: true }).click()
    const widgetSettings = page.getByRole('dialog', { name: '小组件设置', exact: true })
    assert.equal(await widgetSettings.getByLabel('小组件桌面尺寸').inputValue(), '2x1')
    await widgetSettings.getByLabel('小组件桌面尺寸').selectOption('1x1')
    await widgetSettings.getByRole('button', { name: '关闭', exact: true }).click()
    await fishTile.locator('.fish-tile-1x1').click()
    await fishTile.locator('.tile-count').filter({ hasText: '1' }).waitFor()
    await fishTile.click({ button: 'right' })
    await page.getByRole('button', { name: '小组件设置', exact: true }).click()
    await widgetSettings.getByRole('checkbox').check()
    await widgetSettings.getByRole('button', { name: '关闭', exact: true }).click()
    await fishTile.getByText('此组件已暂停', { exact: true }).waitFor()
    await page.reload()
    await fishTile.getByText('此组件已暂停', { exact: true }).waitFor()
    await fishTile.click({ button: 'right' })
    await page.getByRole('button', { name: '小组件设置', exact: true }).click()
    await widgetSettings.getByRole('checkbox').uncheck()
    await widgetSettings.getByRole('button', { name: '关闭', exact: true }).click()
    await fishTile.locator('.tile-count').filter({ hasText: '1' }).waitFor()
    await fishTile.click({ button: 'right' })
    await page.getByRole('button', { name: '小组件设置', exact: true }).click()
    await widgetSettings.getByText('已启用', { exact: true }).waitFor()
    await widgetSettings.getByText(/^已发布\s*·/).waitFor()
    await widgetSettings.getByRole('button', { name: '关闭', exact: true }).click()
    console.log(
      '30 published widgets, add while experimental toggle is off, interaction, pause and restart checks passed',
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
    await page.keyboard.press('?')
    const manager = page.getByRole('dialog', { name: '桌面管理与快捷键' })
    await manager.waitFor()
    await manager.getByLabel('恢复点名称').fill('E2E initial')
    await manager.getByRole('button', { name: '保存布局恢复点', exact: true }).click()
    await manager.getByRole('button', { name: '锁定布局', exact: true }).click()
    await manager
      .getByRole('button', { name: '一键整理', exact: true })
      .isDisabled()
      .then((value) => assert.equal(value, true))
    await manager.getByRole('button', { name: '关闭桌面管理' }).click()
    await page.reload()
    await page.getByRole('button', { name: '桌面管理与快捷键', exact: true }).click()
    await manager.getByRole('button', { name: '解锁布局', exact: true }).click()
    await manager.getByRole('button', { name: '恢复E2E initial', exact: true }).click()
    await manager.getByRole('status').filter({ hasText: '布局已恢复' }).waitFor()
    await manager.getByRole('button', { name: '一键整理', exact: true }).click()
    await manager.getByRole('button', { name: '关闭桌面管理' }).click()
    const other = await openTab(context)
    for (const tab of [page, other]) await tab.getByLabel('切换到 程序员 内容区').click()
    await other.setViewportSize({ width: 480, height: 900 })
    // Both home and search have Google. Wait for the incoming grid on each page.
    for (const tab of [other, page]) {
      await tab.locator('button[aria-label="Bing"]').waitFor()
      await tab.locator('.tab-slide-enter-active').waitFor({ state: 'detached' })
    }
    await page.bringToFront()
    await checkDesktopDrag(page)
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
    await page.waitForFunction(() => {
      const undo = document.querySelector('button[aria-label="撤销布局调整"]')
      return undo instanceof HTMLButtonElement && !undo.disabled
    })
    await page.getByRole('button', { name: '撤销布局调整' }).click()
    await waitForSize(false)
    await page.keyboard.press('Control+Shift+z')
    await waitForSize(true)
    await page.keyboard.press('Control+z')
    await waitForSize(false)
    // Rectangle selection starts on empty grid space and excludes widgets/add tiles.
    await page
      .getByRole('button', { name: '取消全选', exact: true })
      .count()
      .then(async (count) => {
        if (count) await page.getByRole('button', { name: '取消全选', exact: true }).click()
      })
    const rect = await googleTile.boundingBox()
    await page.mouse.move(rect.x + 2, rect.y - 4)
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width - 2, rect.y + rect.height - 2, { steps: 12 })
    await page.mouse.up()
    await page.locator('button[aria-label="Google"][aria-pressed="true"]').waitFor()
    // An unselected website is transferred alone, even when others are selected.
    const bing = await page.locator('button[aria-label="Bing"]').boundingBox()
    const destination = await page.locator('[data-desktop-channel="favorite"]').boundingBox()
    await page.mouse.move(bing.x + bing.width / 2, bing.y + bing.height / 2)
    await page.mouse.down()
    await page.mouse.move(
      destination.x + destination.width / 2,
      destination.y + destination.height / 2,
      { steps: 24 },
    )
    await page
      .locator('[data-desktop-channel="favorite"][data-desktop-drop-active="true"]')
      .waitFor()
    await page.mouse.up()
    await page.locator('button[aria-label="Bing"]').waitFor({ state: 'detached' })
    await page.getByLabel('切换到 产品 内容区').click()
    await page.locator('button[aria-label="Bing"]').waitFor()
    await page.getByLabel('切换到 程序员 内容区').click()
    await page.locator('.tab-slide-enter-active').waitFor({ state: 'detached' })
    await page.locator('button[aria-label="Google"]').click({ modifiers: ['Control'] })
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
    await page.keyboard.press('Escape')
    await page.locator('.tools-bar').waitFor({ state: 'detached' })
    await folder.click()
    await page.getByRole('button', { name: '管理文件夹', exact: true }).click()
    await page.getByLabel('搜索文件夹内网站').fill('Google')
    assert.equal(await page.locator('.ios-folder-item').count(), 1)
    await page.getByLabel('搜索文件夹内网站').fill('')
    await page.getByRole('button', { name: '后移Google', exact: true }).click()
    assert.match(await page.locator('.ios-folder-item').first().innerText(), /百度/)
    await page.getByRole('dialog', { name: 'TabPure test', exact: true }).press('Escape')
    await page.locator('.folder-backdrop').waitFor({ state: 'detached' })
    await other.close()
    await page.getByLabel('切换到 产品 内容区').click()
    await page.locator('[data-desktop-item="app:zhihu"]').waitFor()
    await page.locator('.tab-slide-enter-active').waitFor({ state: 'detached' })
    await checkDesktopDrag(page, true)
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
    await input.setInputFiles(file)
    await page.getByText(/SHA-256 校验通过/).waitFor()
    await page.getByLabel('完整恢复', { exact: true }).uncheck()
    assert.equal(await page.getByRole('button', { name: '确认恢复' }).isDisabled(), true)
    await page.getByRole('button', { name: '取消预览' }).click()
    assert.equal(await page.evaluate(() => localStorage.getItem('itab-stale')), 'old')
    await input.setInputFiles(file)
    await Promise.all([
      page.waitForEvent('load'),
      page.getByRole('button', { name: '确认恢复' }).click(),
    ])
    await page.getByLabel('切换到 程序员 内容区').click()
    await folder.waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('itab-stale')), null)
    const mirror = await page.evaluate(() =>
      chrome.storage.local.get(['itab-stale', 'itab-sync-meta:itab-stale']),
    )
    assert.equal(mirror['itab-stale'], undefined)
    assert.equal(mirror['itab-sync-meta:itab-stale'], undefined)
    await page.getByRole('button', { name: '设置', exact: true }).click()
    await page.getByText('备份与恢复', { exact: true }).first().click()
    await page.getByText('恢复前自动保存', { exact: true }).first().waitFor()
    await page.getByRole('button', { name: '预览', exact: true }).first().click()
    await page.getByLabel('完整恢复', { exact: true }).uncheck()
    await page.getByLabel(/小组件内容与其他数据/).check()
    page.once('dialog', (dialog) => dialog.accept())
    await Promise.all([
      page.waitForEvent('load'),
      page.getByRole('button', { name: '确认恢复' }).click(),
    ])
    await page.getByLabel('切换到 程序员 内容区').click()
    await folder.waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('itab-stale')), 'old')
    await page.getByRole('button', { name: '设置', exact: true }).click()
    await page.getByText('备份与恢复', { exact: true }).first().click()
    await input.setInputFiles(file)
    page.once('dialog', (dialog) => dialog.accept())
    await Promise.all([
      page.waitForEvent('load'),
      page.getByRole('button', { name: '确认恢复' }).click(),
    ])
    await page.getByLabel('切换到 程序员 内容区').click()
    await folder.waitFor()
    console.log(
      'Backup preview, cancellation, selective recovery point and full restore checks passed',
    )
  } finally {
    if (errors.length) console.log('Browser errors:', errors)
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
