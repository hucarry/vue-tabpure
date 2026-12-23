<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, shallowRef } from 'vue'
import solarLunar from 'solarlunar'
import { useItabStore } from '../../stores/itab'
import { safeOpenUrl } from '../../utils/url'
import baiduLogo from '../../assets/search-engines/baidu.svg'
import bingLogo from '../../assets/search-engines/bing.svg'
import duckDuckGoLogo from '../../assets/search-engines/duckduckgo.svg'
import googleLogo from '../../assets/search-engines/google.svg'
import sogouLogo from '../../assets/search-engines/sogou.svg'
import so360Logo from '../../assets/search-engines/so360.svg'

const itabStore = useItabStore()
const searchQuery = ref('')
const isEngineMenuOpen = shallowRef(false)

interface SearchEngineOption {
  id: string
  name: string
  mark: string
  logo: string
  buildUrl: (query: string) => string
}

const searchEngines: SearchEngineOption[] = [
  {
    id: 'bing',
    name: 'Bing',
    mark: 'B',
    logo: bingLogo,
    buildUrl: (query) => `https://www.bing.com/search?q=${query}`,
  },
  {
    id: 'baidu',
    name: '\u767e\u5ea6',
    mark: '\u767e',
    logo: baiduLogo,
    buildUrl: (query) => `https://www.baidu.com/s?wd=${query}`,
  },
  {
    id: 'google',
    name: 'Google',
    mark: 'G',
    logo: googleLogo,
    buildUrl: (query) => `https://www.google.com/search?q=${query}`,
  },
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    mark: 'D',
    logo: duckDuckGoLogo,
    buildUrl: (query) => `https://duckduckgo.com/?q=${query}`,
  },
  {
    id: 'sogou',
    name: '\u641c\u72d7',
    mark: '\u641c',
    logo: sogouLogo,
    buildUrl: (query) => `https://www.sogou.com/web?query=${query}`,
  },
  {
    id: 'so360',
    name: '360',
    mark: '360',
    logo: so360Logo,
    buildUrl: (query) => `https://www.so.com/s?q=${query}`,
  },
]

const defaultSearchEngine = searchEngines[0] as SearchEngineOption
const selectedSearchEngine = computed(
  () =>
    searchEngines.find((engine) => engine.id === itabStore.settings.searchEngine) ??
    defaultSearchEngine,
)

const clockColor = computed(() => {
  const configured = itabStore.settings.timeColor.trim().toLowerCase()
  return configured === '#ffffff' || configured === '#fff'
    ? 'var(--app-text-primary)'
    : itabStore.settings.timeColor
})

const now = shallowRef(new Date())
let timerId: number | undefined

onMounted(() => {
  timerId = window.setInterval(() => {
    now.value = new Date()
  }, 500)
})

onUnmounted(() => {
  if (timerId !== undefined) {
    window.clearInterval(timerId)
  }
})

const weekdayLabels = [
  '\u661f\u671f\u65e5',
  '\u661f\u671f\u4e00',
  '\u661f\u671f\u4e8c',
  '\u661f\u671f\u4e09',
  '\u661f\u671f\u56db',
  '\u661f\u671f\u4e94',
  '\u661f\u671f\u516d',
]

const displayClock = computed(() => {
  let hoursNum = now.value.getHours()
  const is24 = itabStore.settings.timeFields.includes('hour24')
  let ampm = ''
  if (!is24) {
    ampm = hoursNum >= 12 ? '\u4e0b\u5348' : '\u4e0a\u5348'
    hoursNum = hoursNum % 12
    if (hoursNum === 0) hoursNum = 12
  }

  const hours = String(hoursNum).padStart(2, '0')
  const minutes = String(now.value.getMinutes()).padStart(2, '0')
  const showSec = itabStore.settings.timeFields.includes('seconds')
  const seconds = showSec ? ':' + String(now.value.getSeconds()).padStart(2, '0') : ''

  return `${ampm}${hours}:${minutes}${seconds}`
})

const displayDate = computed(() => {
  const parts: string[] = []
  const year = now.value.getFullYear()
  const month = now.value.getMonth() + 1
  const date = now.value.getDate()

  if (itabStore.settings.timeFields.includes('date')) {
    parts.push(`${month}\u6708${date}\u65e5`)
  }
  if (itabStore.settings.timeFields.includes('week')) {
    parts.push(weekdayLabels[now.value.getDay()] || '')
  }
  if (itabStore.settings.timeFields.includes('lunar')) {
    const lunar = solarLunar.solar2lunar(year, month, date)
    const lunarLabel =
      typeof lunar === 'object' && lunar.monthCn && lunar.dayCn
        ? `\u519c\u5386${lunar.monthCn}${lunar.dayCn}`
        : ''
    if (lunarLabel) parts.push(lunarLabel)
  }

  return parts.join(' ')
})

function handleSearch() {
  if (!searchQuery.value.trim()) return
  isEngineMenuOpen.value = false
  const encodedQuery = encodeURIComponent(searchQuery.value.trim())
  const searchUrl = selectedSearchEngine.value.buildUrl(encodedQuery)
  safeOpenUrl(searchUrl, itabStore.settings.newTabSearch ? '_blank' : '_self')
}

function toggleEngineMenu() {
  isEngineMenuOpen.value = !isEngineMenuOpen.value
}

function selectSearchEngine(engineId: string) {
  itabStore.settings.searchEngine = engineId
  isEngineMenuOpen.value = false
}
</script>

<template>
  <header class="clock-search">
    <h1
      v-if="itabStore.settings.showTime"
      class="clock-title"
      :style="{
        fontSize: `min(${itabStore.settings.timeSize}px, ${displayClock.length > 8 ? 13 : displayClock.length > 5 ? 18 : 29}cqw, 13dvh)`,
        fontFamily:
          itabStore.settings.timeFont === 'system-ui' ? 'system-ui' : itabStore.settings.timeFont,
        color: clockColor,
        fontWeight: itabStore.settings.timeFields.includes('bold') ? 'bold' : 'normal',
      }"
    >
      {{ displayClock }}
    </h1>

    <p
      v-if="itabStore.settings.showTime && displayDate"
      class="date-label"
      :style="{
        fontFamily:
          itabStore.settings.timeFont === 'system-ui' ? 'system-ui' : itabStore.settings.timeFont,
        fontWeight: itabStore.settings.timeFields.includes('bold') ? 'bold' : 'normal',
      }"
    >
      {{ displayDate }}
    </p>

    <form
      v-if="itabStore.settings.showSearch"
      class="search-capsule"
      role="search"
      @submit.prevent="handleSearch"
      :style="{
        height: `${itabStore.settings.searchHeight}px`,
        borderRadius: `${itabStore.settings.searchRadius}px`,
        backgroundColor: `rgba(255, 255, 255, ${itabStore.settings.searchOpacity})`,
      }"
    >
      <div class="source-picker">
        <button
          class="source-button"
          type="button"
          aria-label="选择搜索引擎"
          :aria-expanded="isEngineMenuOpen"
          @click="toggleEngineMenu"
        >
          <img
            class="source-logo"
            :src="selectedSearchEngine.logo"
            :alt="selectedSearchEngine.name"
          />
          <span class="material-symbols-outlined expand-icon">expand_more</span>
        </button>
        <div v-if="isEngineMenuOpen" class="source-menu" role="menu">
          <button
            v-for="engine in searchEngines"
            :key="engine.id"
            class="source-menu-item"
            :class="{ 'source-menu-item-active': engine.id === selectedSearchEngine.id }"
            type="button"
            role="menuitem"
            @click="selectSearchEngine(engine.id)"
          >
            <img class="source-logo source-menu-logo" :src="engine.logo" :alt="engine.name" />
            <span>{{ engine.name }}</span>
            <span
              v-if="engine.id === selectedSearchEngine.id"
              class="material-symbols-outlined source-check"
            >
              done
            </span>
          </button>
        </div>
      </div>
      <input
        class="search-input"
        type="search"
        placeholder="输入搜索内容"
        aria-label="搜索内容"
        v-model="searchQuery"
      />
      <button class="search-button" type="submit" aria-label="搜索">
        <span class="material-symbols-outlined">search</span>
      </button>
    </form>
  </header>
</template>

<style scoped>
.clock-search {
  container-type: inline-size;
  position: relative;
  z-index: 40;
  display: flex;
  grid-row: 2;
  width: min(760px, 100%);
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  align-self: center;
  margin: 0;
  text-align: center;
}

.clock-title {
  margin: 0 0 6px;
  color: var(--app-text-primary);
  font-size: 120px;
  font-weight: 800;
  letter-spacing: 0;
  line-height: 1;
  text-shadow: 0 18px 48px rgba(0, 0, 0, 0.28);
}

.date-label {
  margin: 0 0 20px;
  color: var(--app-text-primary);
  font-size: 19px;
  font-weight: 600;
  line-height: 26px;
}

.search-capsule {
  position: relative;
  z-index: 2;
  display: flex;
  width: min(640px, 100%);
  height: 56px;
  align-items: center;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(40px);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 10px 30px rgba(0, 0, 0, 0.15);
  transition: box-shadow 300ms ease;
}

.search-capsule:hover {
  box-shadow:
    inset 1px 1px 0 rgba(255, 255, 255, 0.14),
    0 0 30px rgba(255, 255, 255, 0.1);
}

.search-capsule:focus-within {
  border-color: rgba(255, 255, 255, 0.36);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 0 0 3px rgba(255, 255, 255, 0.16),
    0 12px 32px rgba(0, 0, 0, 0.18);
}

.source-picker {
  position: relative;
  flex: none;
}

.source-button {
  display: inline-flex;
  height: 32px;
  align-items: center;
  gap: 10px;
  margin-left: 22px;
  padding: 0 16px 0 0;
  border: 0;
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
  color: var(--search-placeholder);
  cursor: pointer;
}

.source-button[aria-expanded='true'] .expand-icon {
  transform: rotate(180deg);
}

.source-logo {
  width: 20px;
  height: 20px;
  object-fit: contain;
}

.expand-icon {
  font-size: 18px;
  transition: transform 160ms ease;
}

.source-menu {
  position: absolute;
  left: 0;
  top: calc(100% + 10px);
  z-index: 100;
  display: flex;
  width: max-content;
  max-width: min(600px, calc(100vw - 48px));
  gap: 2px;
  padding: 4px;
  overflow-x: auto;
  scrollbar-width: none;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 999px;
  background: rgba(20, 22, 28, 0.72);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 12px 32px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(28px) saturate(160%);
  -webkit-backdrop-filter: blur(28px) saturate(160%);
}

.source-menu::-webkit-scrollbar {
  display: none;
}

.source-menu-item {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid transparent;
  border-radius: 999px;
  padding: 5px 11px;
  background: transparent;
  color: rgba(255, 255, 255, 0.76);
  cursor: pointer;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
  transition:
    background-color 180ms ease,
    border-color 180ms ease,
    color 180ms ease,
    box-shadow 180ms ease;
}

.source-menu-item:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.source-menu-item-active {
  background: rgba(255, 255, 255, 0.18);
  border-color: rgba(255, 255, 255, 0.22);
  color: #fff;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.18),
    0 2px 8px rgba(0, 0, 0, 0.16);
}

.source-menu-logo {
  width: 16px;
  height: 16px;
}

.source-check {
  display: none;
}

.search-input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--search-text);
  font: inherit;
  font-size: 16px;
  line-height: 24px;
}

.search-input:focus,
.search-input:focus-visible {
  outline: none !important;
  box-shadow: none;
}

.search-input::placeholder {
  color: var(--search-placeholder);
}

.search-button {
  display: grid;
  width: 44px;
  height: 44px;
  margin-right: 6px;
  place-items: center;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--search-placeholder);
  cursor: pointer;
  transition:
    background 220ms ease,
    color 220ms ease;
}

.search-button:hover {
  background: rgba(255, 255, 255, 0.14);
  color: var(--search-text);
}

.search-button .material-symbols-outlined {
  font-size: 22px;
}

.material-symbols-outlined {
  font-variation-settings:
    'FILL' 0,
    'wght' 300,
    'GRAD' 0,
    'opsz' 24;
}

@media (max-width: 720px) {
  .clock-search {
    margin-bottom: 4px;
  }

  .clock-title {
    margin-bottom: 2px;
    font-size: 52px;
  }

  .date-label {
    margin-bottom: 10px;
    font-size: 13px;
    line-height: 18px;
  }

  .search-shell {
    position: relative;
    height: 42px;
  }

  .source-picker {
    position: static;
  }

  .source-menu {
    left: 0;
    right: 0;
    top: calc(100% + 8px);
    width: 100%;
    max-width: 100%;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    border-radius: 18px;
    padding: 6px;
    gap: 6px;
    overflow-x: visible;
    background: rgba(22, 26, 34, 0.92);
  }

  .source-menu-item {
    width: 100%;
    padding: 6px 8px;
    font-size: 12px;
  }
}

@media (max-height: 820px) and (min-width: 900px) {
  .clock-title {
    font-size: 92px;
  }

  .date-label {
    margin-bottom: 38px;
    font-size: 17px;
  }
}
</style>
