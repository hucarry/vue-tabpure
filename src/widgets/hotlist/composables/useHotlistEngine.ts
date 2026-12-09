import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { sources, defaultMockData, type SourceId, type HotItem, type SourceConfig } from '../types'

export function useHotlistEngine() {
  const currentSource = ref<SourceId>('weibo')
  const mockData = ref<Record<SourceId, HotItem[]>>(JSON.parse(JSON.stringify(defaultMockData)))
  const selectedIndex = ref(0)
  const searchQuery = ref('')
  const isRefreshing = ref(false)
  const tickerIndex = ref(0)
  let tickerInterval: number | null = null
  let refreshTimeout: ReturnType<typeof setTimeout> | null = null

  const activeItems = computed(() => mockData.value[currentSource.value] || [])

  const currentSourceConfig = computed(() => {
    return (sources.find((s) => s.id === currentSource.value) || sources[0]) as SourceConfig
  })

  const filteredItems = computed(() => {
    if (!searchQuery.value.trim()) return activeItems.value
    const q = searchQuery.value.toLowerCase()
    return activeItems.value.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.desc && item.desc.toLowerCase().includes(q)) ||
        (item.category && item.category.toLowerCase().includes(q)),
    )
  })

  const currentSelectedProduct = computed<HotItem>(() => {
    const items = filteredItems.value
    if (items.length === 0) {
      return {
        id: 'empty',
        rank: 0,
        title: '暂无符合条件的热搜',
        score: '0',
        trend: 'normal',
        desc: '请输入其他关键字重新搜索。',
      }
    }
    if (selectedIndex.value >= items.length) {
      selectedIndex.value = 0
    }
    return (items[selectedIndex.value] || items[0]) as HotItem
  })

  const chartPath = computed(() => {
    const item = currentSelectedProduct.value
    if (!item || item.id === 'empty') return 'M 10 70 Q 50 70, 90 70 T 290 70'

    const hash = item.title.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    const points: { x: number; y: number }[] = []
    const steps = 6
    const width = 280
    const height = 90

    for (let i = 0; i <= steps; i++) {
      const x = (width / steps) * i + 10
      const randomOffset = ((hash * (i + 1)) % 37) / 37
      let baseHeight = height * 0.7
      if (i === 1) baseHeight = height * 0.55
      if (i === 3 || i === 4) baseHeight = height * 0.25
      if (i === 5) baseHeight = height * 0.4

      const y = baseHeight + (randomOffset * 25 - 12)
      points.push({ x, y })
    }

    let path = `M ${points[0]!.x} ${points[0]!.y}`
    for (let i = 0; i < points.length - 1; i++) {
      const curr = points[i]!
      const next = points[i + 1]!
      const mx = (curr.x + next.x) / 2
      const my = (curr.y + next.y) / 2
      path += ` Q ${curr.x} ${curr.y}, ${mx} ${my}`
    }
    const last = points[points.length - 1]!
    path += ` T ${last.x} ${last.y}`
    return path
  })

  function handleRefresh() {
    if (isRefreshing.value) return
    isRefreshing.value = true
    refreshTimeout = setTimeout(() => {
      refreshTimeout = null
      const currentList = mockData.value[currentSource.value]
      if (currentList && currentList.length > 0) {
        const [first, ...rest] = currentList
        if (first) {
          mockData.value[currentSource.value] = [...rest, first]
          mockData.value[currentSource.value].forEach((item, index) => {
            item.rank = index + 1
          })
        }
      }
      isRefreshing.value = false
    }, 800)
  }

  function startTicker() {
    stopTicker()
    tickerInterval = window.setInterval(() => {
      const listLength = activeItems.value.length
      if (listLength > 0) {
        tickerIndex.value = (tickerIndex.value + 1) % Math.min(listLength, 5)
      }
    }, 3500)
  }

  function stopTicker() {
    if (tickerInterval) {
      clearInterval(tickerInterval)
      tickerInterval = null
    }
  }

  function cycleSource() {
    const currentIdx = sources.findIndex((s) => s.id === currentSource.value)
    const nextIdx = (currentIdx + 1) % sources.length
    currentSource.value = sources[nextIdx]!.id
  }

  function handleSelectSource(sourceId: SourceId) {
    currentSource.value = sourceId
  }

  watch(currentSource, () => {
    tickerIndex.value = 0
  })

  onMounted(() => {
    startTicker()
  })

  onUnmounted(() => {
    stopTicker()
    if (refreshTimeout !== null) {
      clearTimeout(refreshTimeout)
      refreshTimeout = null
    }
  })

  return {
    currentSource,
    sources,
    activeItems,
    selectedIndex,
    searchQuery,
    isRefreshing,
    tickerIndex,
    currentSourceConfig,
    filteredItems,
    currentSelectedProduct,
    chartPath,
    handleRefresh,
    cycleSource,
    handleSelectSource,
  }
}
