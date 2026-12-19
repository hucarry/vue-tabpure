import { ref, computed, watch, getCurrentInstance, onMounted, onUnmounted } from 'vue'
import { useWidgetStorage } from '../../../composables/useWidgetStorage'
import { usePageVisibility } from '../../../composables/usePageVisibility'
import { useWidgetContext } from '../../../composables/useWidgetRuntime'
import { createUniqueId } from '../../../utils/id'
import { fetchWithRetry } from '../../../utils/fetchWithRetry'
import {
  defaultFinanceList,
  type FinanceItem,
  type StockSuggestion,
  type ApiSourceType,
} from '../types'

export function getTencentSymbol(code: string): string {
  const c = code.trim().toUpperCase()
  if (/^[A-Z]+$/.test(c)) return `us${c}`
  if (c.length === 5) return `hk${c}`
  if (c.length === 6) {
    if (c === '000001') return 'sh000001'
    if (c.startsWith('6') || c.startsWith('9') || c.startsWith('5')) return `sh${c}`
    return `sz${c}`
  }
  return c.toLowerCase()
}

export function getSinaSymbol(code: string): string {
  const c = code.trim().toUpperCase()
  if (/^[A-Z]+$/.test(c)) return `gb_${c.toLowerCase()}`
  if (c.length === 5) return `rt_hk${c}`
  if (c.length === 6) {
    if (c === '000001') return 'sh000001'
    if (c.startsWith('6') || c.startsWith('9') || c.startsWith('5')) return `sh${c}`
    return `sz${c}`
  }
  return c.toLowerCase()
}

export function getSvgPath(history: number[]): string {
  if (history.length < 2) return ''
  const min = Math.min(...history)
  const max = Math.max(...history)
  const range = max - min || 1

  const width = 80
  const height = 24
  const points = history.map((val, idx) => {
    const x = (idx / (history.length - 1)) * width
    const y = height - ((val - min) / range) * height
    return `${x},${y}`
  })
  return `M ${points.join(' L ')}`
}

export function useFinanceEngine(widgetId?: string) {
  const isPreview = useWidgetContext()?.preview ?? false
  const { isPageVisible } = usePageVisibility()
  const lifecycleController = new AbortController()

  const watchlist = useWidgetStorage<FinanceItem[]>('itab-finance-watchlist', defaultFinanceList, {
    widgetId,
    debounce: 300,
  })

  const apiSource = useWidgetStorage<ApiSourceType>('itab-finance-api-source', 'simulated', {
    widgetId,
    debounce: 300,
  })

  let updateInterval: number | undefined
  let updateInFlight = false
  let debounceTimer: number | undefined
  let suggestionBlurTimeout: number | undefined

  function simulateMarketDynamics() {
    watchlist.value = watchlist.value.map((item) => {
      const change = (Math.random() - 0.48) * (item.price * 0.002)
      const newPrice = Number((item.price + change).toFixed(item.type === 'fund' ? 3 : 2))
      const yesterdayPrice = item.price / (1 + item.changePercent / 100)
      const newPercent = Number((((newPrice - yesterdayPrice) / yesterdayPrice) * 100).toFixed(2))
      const newHistory = [...item.history.slice(1), newPrice]

      return {
        ...item,
        price: newPrice,
        changePercent: newPercent,
        history: newHistory,
      }
    })
  }

  async function fetchTencentData(watchlistItems: FinanceItem[]) {
    if (watchlistItems.length === 0) return
    const symbols = watchlistItems.map((item) => getTencentSymbol(item.code))
    try {
      const text = await fetchWithRetry<string>(
        `https://qt.gtimg.cn/q=${symbols.join(',')}`,
        {
          signal: lifecycleController.signal,
        },
        { responseType: 'text', timeout: 8000 },
      )
      const lines = text.split('\n').filter(Boolean)
      const dataMap: Record<string, { price: number; changePercent: number }> = {}

      for (const line of lines) {
        const match = line.match(/v_([a-zA-Z0-9_]+)="([^"]+)"/)
        if (match && match[1] && match[2]) {
          const symbol = match[1].toLowerCase()
          const dataStr = match[2]
          const parts = dataStr.split('~')
          if (parts.length > 5) {
            const current = parseFloat(parts[3] || '0')
            const yesterday = parseFloat(parts[4] || '0')
            const pct =
              yesterday > 0 ? Number((((current - yesterday) / yesterday) * 100).toFixed(2)) : 0
            dataMap[symbol] = {
              price: current,
              changePercent: pct,
            }
          }
        }
      }

      watchlist.value = watchlist.value.map((item) => {
        const sym = getTencentSymbol(item.code).toLowerCase()
        const live = dataMap[sym]
        if (live) {
          const newHistory = [...item.history.slice(1), live.price]
          return {
            ...item,
            price: live.price,
            changePercent: live.changePercent,
            history: newHistory,
          }
        }
        return item
      })
    } catch (error) {
      if (!lifecycleController.signal.aborted) {
        console.error('Failed to fetch Tencent data:', error)
      }
    }
  }

  async function fetchSinaData(watchlistItems: FinanceItem[]) {
    if (watchlistItems.length === 0) return
    const symbols = watchlistItems.map((item) => getSinaSymbol(item.code))
    try {
      const text = await fetchWithRetry<string>(
        `https://hq.sinajs.cn/list=${symbols.join(',')}`,
        {
          signal: lifecycleController.signal,
        },
        { responseType: 'text', timeout: 8000 },
      )
      const lines = text.split('\n').filter(Boolean)
      const dataMap: Record<string, { price: number; changePercent: number }> = {}

      for (const line of lines) {
        const match = line.match(/var hq_str_([a-zA-Z0-9_]+)="([^"]+)"/)
        if (match && match[1] && match[2]) {
          const symbol = match[1].toLowerCase()
          const dataStr = match[2]
          const parts = dataStr.split(',')
          if (parts.length > 5) {
            let current = 0
            let yesterday = 0

            if (symbol.startsWith('gb_')) {
              current = parseFloat(parts[1] || '0')
              yesterday = parseFloat(parts[26] || '0')
            } else if (symbol.startsWith('rt_hk')) {
              current = parseFloat(parts[6] || '0')
              yesterday = parseFloat(parts[3] || '0')
            } else {
              current = parseFloat(parts[3] || '0')
              yesterday = parseFloat(parts[2] || '0')
            }

            const pct =
              yesterday > 0 ? Number((((current - yesterday) / yesterday) * 100).toFixed(2)) : 0
            dataMap[symbol] = {
              price: current,
              changePercent: pct,
            }
          }
        }
      }

      watchlist.value = watchlist.value.map((item) => {
        const sym = getSinaSymbol(item.code).toLowerCase()
        const live = dataMap[sym]
        if (live) {
          const newHistory = [...item.history.slice(1), live.price]
          return {
            ...item,
            price: live.price,
            changePercent: live.changePercent,
            history: newHistory,
          }
        }
        return item
      })
    } catch (error) {
      if (!lifecycleController.signal.aborted) {
        console.error('Failed to fetch Sina data:', error)
      }
    }
  }

  async function updateMarketData() {
    if (isPreview || !isPageVisible.value || updateInFlight) return
    updateInFlight = true

    try {
      if (apiSource.value === 'simulated') {
        simulateMarketDynamics()
      } else if (apiSource.value === 'tencent') {
        await fetchTencentData(watchlist.value)
      } else if (apiSource.value === 'sina') {
        await fetchSinaData(watchlist.value)
      }
    } finally {
      updateInFlight = false
    }
  }

  function restartMarketUpdates() {
    if (updateInterval) {
      window.clearInterval(updateInterval)
      updateInterval = undefined
    }

    if (isPreview || !isPageVisible.value) return

    updateMarketData()
    const intervalTime = apiSource.value === 'simulated' ? 4000 : 10000
    updateInterval = window.setInterval(updateMarketData, intervalTime)
  }

  watch([apiSource, isPageVisible], restartMarketUpdates)

  const activeIndex = ref(0)
  let rotationInterval: number | undefined

  if (getCurrentInstance()) {
    onMounted(() => {
      restartMarketUpdates()
      if (isPreview) return
      rotationInterval = window.setInterval(() => {
        if (watchlist.value.length > 0) {
          activeIndex.value = (activeIndex.value + 1) % watchlist.value.length
        }
      }, 5000)
    })

    onUnmounted(() => {
      lifecycleController.abort()
      if (updateInterval) window.clearInterval(updateInterval)
      if (rotationInterval) window.clearInterval(rotationInterval)
      if (debounceTimer !== undefined) window.clearTimeout(debounceTimer)
      if (suggestionBlurTimeout !== undefined) window.clearTimeout(suggestionBlurTimeout)
    })
  }

  const activeItem = computed(() => {
    if (watchlist.value.length === 0) return null
    return watchlist.value[activeIndex.value % watchlist.value.length]
  })

  const newItemName = ref('')
  const newItemCode = ref('')
  const newItemType = ref<'stock' | 'fund'>('stock')
  const newItemPrice = ref(10.0)

  const suggestions = ref<StockSuggestion[]>([])
  const showSuggestions = ref(false)
  const isSelectingSuggestion = ref(false)

  function decodeUnicode(str: string): string {
    return str.replace(/\\u([0-9a-fA-F]{4})/g, (_, grp) => {
      return String.fromCharCode(grp ? parseInt(grp, 16) : 0)
    })
  }

  async function querySuggestions(query: string) {
    if (isPreview) return
    if (!query.trim()) {
      suggestions.value = []
      return
    }
    try {
      const text = await fetchWithRetry<string>(
        `https://smartbox.gtimg.cn/s3/?q=${encodeURIComponent(query)}&t=all`,
        { signal: lifecycleController.signal },
        { responseType: 'text', timeout: 8000 },
      )
      const match = text.match(/v_hint="([\s\S]*?)"/)
      if (match && match[1] && match[1] !== 'N') {
        const decodedText = decodeUnicode(match[1])
        const items = decodedText.split('^').filter(Boolean)
        const list: StockSuggestion[] = []
        for (const item of items) {
          const parts = item.split('~')
          if (parts.length >= 5) {
            const market = parts[0] || ''
            const code = parts[1] || ''
            const name = parts[2] || ''
            const typeCode = parts[4] || ''

            let type: 'stock' | 'fund' = 'stock'
            if (typeCode.includes('JJ') || typeCode.includes('F')) {
              type = 'fund'
            }

            list.push({
              symbol: `${market}${code}`,
              code,
              name,
              type,
            })
          }
        }
        suggestions.value = list.slice(0, 8)
      } else {
        suggestions.value = []
      }
    } catch (error) {
      if (!lifecycleController.signal.aborted) {
        console.error('Failed to fetch suggestions:', error)
      }
    }
  }

  async function fetchSingleStockPrice(item: StockSuggestion) {
    if (isPreview) return
    try {
      const text = await fetchWithRetry<string>(
        `https://qt.gtimg.cn/q=${item.symbol.toLowerCase()}`,
        {
          signal: lifecycleController.signal,
        },
        { responseType: 'text', timeout: 8000 },
      )
      const match = text.match(/v_[a-zA-Z0-9_]+="([^"]+)"/)
      if (match && match[1]) {
        const parts = match[1].split('~')
        if (parts.length > 5) {
          const price = parseFloat(parts[3] || '0')
          newItemPrice.value = price
        }
      }
    } catch (e) {
      if (!lifecycleController.signal.aborted) {
        console.error('Failed to fetch default price:', e)
      }
    }
  }

  function selectSuggestion(item: StockSuggestion) {
    isSelectingSuggestion.value = true
    newItemName.value = item.name
    newItemCode.value = item.code
    newItemType.value = item.type

    fetchSingleStockPrice(item)

    suggestions.value = []
    showSuggestions.value = false
  }

  function handleBlur() {
    if (suggestionBlurTimeout !== undefined) {
      window.clearTimeout(suggestionBlurTimeout)
    }
    suggestionBlurTimeout = window.setTimeout(() => {
      suggestionBlurTimeout = undefined
      showSuggestions.value = false
    }, 200)
  }

  watch(newItemName, (newVal) => {
    if (debounceTimer !== undefined) window.clearTimeout(debounceTimer)
    if (isPreview) {
      debounceTimer = undefined
      return
    }
    if (isSelectingSuggestion.value) {
      isSelectingSuggestion.value = false
      return
    }
    debounceTimer = window.setTimeout(() => {
      debounceTimer = undefined
      querySuggestions(newVal)
    }, 300)
  })

  function addItem() {
    if (!newItemName.value.trim() || !newItemCode.value.trim()) return
    const item: FinanceItem = {
      id: createUniqueId('item'),
      name: newItemName.value.trim(),
      code: newItemCode.value.trim().toUpperCase(),
      type: newItemType.value,
      price: newItemPrice.value || 10.0,
      changePercent: 0.0,
      history: [
        newItemPrice.value,
        newItemPrice.value,
        newItemPrice.value,
        newItemPrice.value,
        newItemPrice.value,
      ],
    }
    watchlist.value.push(item)

    newItemName.value = ''
    newItemCode.value = ''
    newItemPrice.value = 10.0

    if (apiSource.value !== 'simulated') {
      updateMarketData()
    }
  }

  function removeItem(id: string) {
    watchlist.value = watchlist.value.filter((item) => item.id !== id)
  }

  return {
    watchlist,
    apiSource,
    activeItem,
    activeIndex,
    newItemName,
    newItemCode,
    newItemType,
    newItemPrice,
    suggestions,
    showSuggestions,
    selectSuggestion,
    handleBlur,
    addItem,
    removeItem,
  }
}
