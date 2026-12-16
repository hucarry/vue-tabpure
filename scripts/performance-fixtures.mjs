const tabs = ['office', 'search', 'favorite', 'games', 'shopping', 'code', 'cloud', 'school']
const createdAt = '2026-12-16 12:00:00'

function makeWebsite(id, label, tab, index) {
  return {
    id,
    label,
    url: `https://performance.invalid/${tab}/${index}`,
    className: 'icon-image',
  }
}

function repeatedToLength(prefix, length, char) {
  return prefix + char.repeat(Math.max(0, length - prefix.length))
}

function distributeLinks() {
  const links = Object.fromEntries(tabs.map((tab) => [tab, []]))
  let siteIndex = 0
  let nestedSiteIndex = 0
  for (const [tabIndex, tab] of tabs.entries()) {
    for (let index = 0; index < 50; index += 1) {
      const site = makeWebsite(`perf-${tab}-${index}`, `Perf ${tab} ${index}`, tab, siteIndex++)
      links[tab].push(site)
    }
    const folderCount = tabIndex < 4 ? 3 : 2
    for (let index = 0; index < folderCount; index += 1)
      links[tab].push({
        id: `perf-folder-${tab}-${index}`,
        label: `Perf folder ${tab} ${index}`,
        className: 'icon-folder',
        children: Array.from({ length: 5 }, (_, child) => {
          const nestedIndex = nestedSiteIndex++
          return makeWebsite(
            `perf-nested-${tab}-${index}-${child}`,
            `Perf nested ${tab} ${index} ${child}`,
            tab,
            nestedIndex,
          )
        }),
      })
    links[tab].push({ id: 'add', label: '添加', className: 'add-icon', isAdd: true })
  }
  return links
}

function todo(id, order) {
  return {
    id,
    text: repeatedToLength(`Performance task ${String(order).padStart(4, '0')} `, 126, 'x'),
    completed: false,
    priority: ['low', 'medium', 'high'][order % 3],
    order,
    createdAt: order + 1,
    updatedAt: order + 1,
  }
}

function note(id, order) {
  return {
    id,
    title: repeatedToLength(`Performance note ${String(order).padStart(3, '0')} `, 32, 't'),
    content: repeatedToLength(`Note ${String(order).padStart(3, '0')} `, 1024, 'x'),
    createdAt,
    updatedAt: createdAt,
    pinned: false,
    color: 'cream',
  }
}

export const scenarios = {
  default: {
    id: 'default',
    description: 'Built-in default desktop and settings; no task or note widgets.',
    storage: {},
    indexedDB: {},
  },
  desktop: {
    id: 'desktop',
    description:
      '500 websites total: 400 direct websites (50 per channel) plus 20 folders with 5 nested websites each; distribute folder tiles as 3 each across office/search/favorite/games and 2 each across shopping/code/cloud/school, with one add tile per channel.',
    storage: {
      'itab-links-by-tab': JSON.stringify(distributeLinks()),
    },
    indexedDB: {},
  },
  widgets: {
    id: 'widgets',
    description:
      'Four widget instances: two todo lists on office (500 tasks each; task text 126 Unicode code points) and two notes widgets on search (50 notes each; title 32 Unicode code points and content 1024 Unicode code points); 0 images.',
    storage: {
      'itab-widgets-by-tab': JSON.stringify({
        office: ['component:todo#perf-todo-a', 'component:todo#perf-todo-b'],
        search: ['component:notes#perf-notes-a', 'component:notes#perf-notes-b'],
      }),
      'itab-layouts-by-tab-responsive': JSON.stringify({}),
      'itab-schema-version:itab-todo-list-component:todo#perf-todo-a': '2',
      'itab-schema-version:itab-todo-list-component:todo#perf-todo-b': '2',
      'itab-schema-version:itab-notes-component:notes#perf-notes-a': '2',
      'itab-schema-version:itab-notes-component:notes#perf-notes-b': '2',
      'itab-todo-list-component:todo#perf-todo-a': JSON.stringify(
        Array.from({ length: 500 }, (_, i) => todo(`todo-a-${i}`, i)),
      ),
      'itab-todo-list-component:todo#perf-todo-b': JSON.stringify(
        Array.from({ length: 500 }, (_, i) => todo(`todo-b-${i}`, i + 500)),
      ),
    },
    indexedDB: {
      'itab-notes-component:notes#perf-notes-a': Array.from({ length: 50 }, (_, i) =>
        note(`note-a-${i}`, i),
      ),
      'itab-notes-component:notes#perf-notes-b': Array.from({ length: 50 }, (_, i) =>
        note(`note-b-${i}`, i + 50),
      ),
    },
  },
}

export async function seedScenario(page, scenario) {
  const fixture = scenarios[scenario]
  if (!fixture) throw new Error(`Unknown performance scenario: ${scenario}`)
  await page.evaluate(
    async ({ keys, indexedDb }) => {
      const prefixes = ['itab-', 'itab:', 'pomodoro-', 'tabpure:']
      for (let index = localStorage.length - 1; index >= 0; index -= 1) {
        const key = localStorage.key(index)
        if (key && prefixes.some((prefix) => key.startsWith(prefix))) localStorage.removeItem(key)
      }

      if (globalThis.chrome?.storage?.local) {
        const all = await chrome.storage.local.get(null)
        const toRemove = Object.keys(all).filter((key) =>
          prefixes.some((prefix) => key.startsWith(prefix)),
        )
        if (toRemove.length) await chrome.storage.local.remove(toRemove)
      }

      const dbName = 'itab-widgets-db'
      await new Promise((resolve, reject) => {
        const request = indexedDB.deleteDatabase(dbName)
        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
        request.onblocked = () => reject(new Error('Cannot reset performance IndexedDB fixture'))
      })
      if (Object.keys(indexedDb).length) {
        await new Promise((resolve, reject) => {
          const request = indexedDB.open(dbName, 1)
          request.onupgradeneeded = () => request.result.createObjectStore('widget-store')
          request.onerror = () => reject(request.error)
          request.onsuccess = () => {
            const database = request.result
            const transaction = database.transaction('widget-store', 'readwrite')
            const store = transaction.objectStore('widget-store')
            for (const [key, value] of Object.entries(indexedDb)) store.put(value, key)
            transaction.oncomplete = () => {
              database.close()
              resolve()
            }
            transaction.onabort = () => reject(transaction.error)
            transaction.onerror = () => reject(transaction.error)
          }
        })
      }

      for (const [key, value] of Object.entries(keys)) localStorage.setItem(key, value)
    },
    { keys: fixture.storage, indexedDb: fixture.indexedDB },
  )
}
