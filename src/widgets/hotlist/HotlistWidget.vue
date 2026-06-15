<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import type { LayoutSize } from '../../types/itab'

const props = defineProps<{
  layoutSize: LayoutSize
  widgetId?: string
}>()

const title = '热搜榜单'

// Types definitions
interface HotItem {
  id: string
  rank: number
  title: string
  score: string
  trend: 'up' | 'down' | 'new' | 'hot' | 'normal'
  desc?: string
  category?: string
  url?: string
}

// Source definition
type SourceId = 'weibo' | 'zhihu' | 'baidu'

interface SourceConfig {
  id: SourceId
  name: string
  color: string
  bgColor: string
  icon: string
}

const sources: SourceConfig[] = [
  { id: 'weibo', name: '微博热搜', color: '#ff8200', bgColor: 'rgba(255, 130, 0, 0.12)', icon: '🔥' },
  { id: 'zhihu', name: '知乎热榜', color: '#0084ff', bgColor: 'rgba(0, 132, 255, 0.12)', icon: '💡' },
  { id: 'baidu', name: '百度热搜', color: '#2932e1', bgColor: 'rgba(41, 50, 225, 0.12)', icon: '🔍' },
]

// Mock feeds data
const mockData: Record<SourceId, HotItem[]> = {
  weibo: [
    { id: 'wb-1', rank: 1, title: 'AI 搜索引擎迎来颠覆式升级', score: '489万', trend: 'hot', desc: '全新一代AI搜索引擎上线，完美支持复杂意图理解与超长上下文逻辑推理。', category: '科技', url: 'https://s.weibo.com/weibo?q=AI%20%E6%90%9C%E7%B4%A2%E5%BC%95%E6%93%8E' },
    { id: 'wb-2', rank: 2, title: '苹果推出全新超薄折叠屏设备', score: '352万', trend: 'up', desc: '新款折叠屏设备厚度仅为4.9毫米，搭载自研M5系列高性能低功耗芯片。', category: '数码', url: 'https://s.weibo.com/weibo?q=%E8%8B%B9%E6%9E%9C%E6%8A%98%E5%8F%A0%E5%B1%8F' },
    { id: 'wb-3', rank: 3, title: '高校开设电子竞技与虚拟主播专业', score: '287万', trend: 'new', desc: '多所知名高校增设电竞产业运营与虚拟偶像数字人策划等前沿交叉专业。', category: '教育', url: 'https://s.weibo.com/weibo?q=%E9%AB%98%E6%A0%A1%E7%94%B5%E5%AD%90%E7%AB%9E%E6%8A%80%E4%B8%9F%E4%B8%9A' },
    { id: 'wb-4', rank: 4, title: '国产单机大作销量突破2500万套', score: '241万', trend: 'hot', desc: '国产动作角色扮演游戏在全球市场掀起狂潮，好评率高达96%。', category: '游戏', url: 'https://s.weibo.com/weibo?q=%E5%9B%BD%E4%BA%A7%E5%8D%95%E6%9C%BA%E5%A4%A7%E4%BD%9C' },
    { id: 'wb-5', rank: 5, title: '全国多地迎来首场夏季强降雨', score: '198万', trend: 'normal', desc: '气象部门发布强对流天气黄色预警，提醒广大市民注意防范城市内涝。', category: '社会', url: 'https://s.weibo.com/weibo?q=%E5%A4%8F%E5%AD%A3%E5%BC%BA%E9%99%8D%E9%9B%A8' },
    { id: 'wb-6', rank: 6, title: '太空望远镜发现宜居带超级地球', score: '165万', trend: 'up', desc: '距地球约40光年外发现一颗拥有大气层和液态水存在可能性的系外行星。', category: '科普', url: 'https://s.weibo.com/weibo?q=%E5%A4%AA%E7%A9%BA%E6%9C%9B%E8%BF%9C%E9%95%9C%E8%B6%85%E7%BA%A7%E5%9C%B0%E7%90%83' },
    { id: 'wb-7', rank: 7, title: '某老牌浏览器宣布正式停更', score: '143万', trend: 'down', desc: '陪伴用户二十余载的一代经典浏览器由于市场份额萎缩决定停止服务维护。', category: '互联网', url: 'https://s.weibo.com/weibo?q=%E6%B5%8F%E8%A7%88%E5%99%A8%E5%81%9C%E6%9B%B4' },
    { id: 'wb-8', rank: 8, title: '端午假期多地景区门票售罄', score: '122万', trend: 'up', desc: '传统民俗文化旅游备受青睐，各大历史古镇、文博场馆预约人数爆满。', category: '旅游', url: 'https://s.weibo.com/weibo?q=%E7%AB%AF%E5%8D%88%E5%81%87%E6%9C%9F%E6%99%AF%E5%8C%BA' },
    { id: 'wb-9', rank: 9, title: '2026高考录取分数线陆续公布', score: '99万', trend: 'new', desc: '各省市教育考试院正式向社会公布普通高校招生各批次录取控制分数线。', category: '教育', url: 'https://s.weibo.com/weibo?q=%E9%AB%98%E8%80%83%E5%88%86%E6%95%B0%E7%BA%BF' },
    { id: 'wb-10', rank: 10, title: '新能源汽车市场渗透率突破50%', score: '85万', trend: 'normal', desc: '行业协会最新数据显示，国内新能源乘用车月度零售销量首次超越传统燃油车。', category: '汽车', url: 'https://s.weibo.com/weibo?q=%E6%96%B0%E8%83%BD%E6%BA%90%E6%B1%BD%E8%BD%A6' },
  ],
  zhihu: [
    { id: 'zh-1', rank: 1, title: '如何看待新型固态电池宣布量产，将带来哪些行业变革？', score: '6200万热度', trend: 'hot', desc: '该固态电池能量密度达500Wh/kg，充电10分钟续航可达800公里，将颠覆电车出行体验。', category: '科学', url: 'https://www.zhihu.com/search?type=content&q=%E5%9B%BA%E6%80%81%E7%94%B5%E6%B1%A0%E9%87%8F%E4%BA%A7' },
    { id: 'zh-2', rank: 2, title: 'AI 程序员已经可以独立接单，初级程序员未来出路在哪里？', score: '4500万热度', trend: 'up', desc: '随着多模态大模型的迭代，AI不仅能写代码，还能独立部署调试，探讨未来的开发模式变化。', category: '职业', url: 'https://www.zhihu.com/search?type=content&q=AI%20%E7%A8%8B%E5%BA%8F%E5%91%98' },
    { id: 'zh-3', rank: 3, title: '有哪些看似反直觉但其实非常科学的冷知识？', score: '3800万热度', trend: 'normal', desc: '知友们分享了一系列在日常生活、物理学、生物学中颠覆常识的趣味科学原理。', category: '科普', url: 'https://www.zhihu.com/search?type=content&q=%E5%8F%8D%E7%9B%B4%E8%A7%89%E5%86%B7%E7%9F%A5%E8%AF%86' },
    { id: 'zh-4', rank: 4, title: '如何评价国产首艘电磁弹射航母顺利完成首次海试？', score: '3100万热度', trend: 'hot', desc: '海试检验了电磁弹射系统、动力系统及雷达通信设备的综合协调与实战效能。', category: '军事', url: 'https://www.zhihu.com/search?type=content&q=%E7%94%B5%E7%A3%81%E5%BC%B9%E5%B0%84%E8%88%AA%E6%AF%8D' },
    { id: 'zh-5', rank: 5, title: '如果每天坚持跑步五公里，身体会发生哪些神奇的改变？', score: '2700万热度', trend: 'up', desc: '运动医学专家与健身达人为您详细剖析长期有氧运动对心肺、骨骼及情绪的积极反馈。', category: '运动', url: 'https://www.zhihu.com/search?type=content&q=%E6%AF%8F%E5%A4%A9%E8%B7%91%E6%AD%A5%E4%BA%94%E5%85%AC%E9%87%8C' },
    { id: 'zh-6', rank: 6, title: '有哪些写得非常惊艳的科幻小说开头？', score: '2100万热度', trend: 'normal', desc: '从经典的宏大叙事到细腻的情感描摹，推荐那些在第一句就瞬间抓住读者眼球的作品。', category: '文学', url: 'https://www.zhihu.com/search?type=content&q=%E7%A7%91%E5%B9%BB%E5%B0%8F%E8%AF%B4%E5%BC%80%E5%A4%B4' },
    { id: 'zh-7', rank: 7, title: '大学毕业后，选择一线城市还是回老家发展，你后悔了吗？', score: '1800万热度', trend: 'down', desc: '打工人的真实心路历程分享：大城市的奋斗拼搏与小城市的安逸惬意，究竟该如何取舍。', category: '职场', url: 'https://www.zhihu.com/search?type=content&q=%E4%B8%80%E7%BA%BF%E5%9F%8E%E5%B8%82%E8%BF%98%E6%98%AF%E5%9B%9E%E8%80%85%E5%AE%B6' },
    { id: 'zh-8', rank: 8, title: '人工智能真的能具备真正的人类情感吗？', score: '1500万热度', trend: 'new', desc: '探讨强人工智能在模拟神经网络与情感回路方面的情感计算局限性与哲学悖论。', category: '科技', url: 'https://www.zhihu.com/search?type=content&q=%E4%BA%BA%E5%B7%A5%E6%99%BA%E8%83%BD%E4%BA%BA%E7%B1%BB%E6%83%85%E6%84%9F' },
    { id: 'zh-9', rank: 9, title: '怎么规划人生中的第一次自由行出国旅游？', score: '1200万热度', trend: 'up', desc: '从护照签证、路线规划、机票酒店预订到防骗指南，保姆级的出境自由行规划手册。', category: '旅行', url: 'https://www.zhihu.com/search?type=content&q=%E8%87%AA%E7%94%B1%E8%A1%8C%E5%87%BA%E5%9B%BD%E6%97%85%E6%B8%B8' },
    { id: 'zh-10', rank: 10, title: '有哪些让你欲罢不能的高分经典纪录片？', score: '980万热度', trend: 'normal', desc: '涵盖自然地理、人文历史、美食探索等维度的顶级视听名作，假期充电必备。', category: '影视', url: 'https://www.zhihu.com/search?type=content&q=%E9%AB%85%E5%88%86%E7%BA%AA%E5%BD%95%E7%89%87' },
  ],
  baidu: [
    { id: 'bd-1', rank: 1, title: '高考首封录取通知书送达', score: '522万', trend: 'hot', desc: '本届高考首份录取通知书由邮政EMS专车送达考生手中，开启了新的人生旅程。', category: '教育', url: 'https://www.baidu.com/s?wd=%E9%AB%98%E8%80%83%E9%A6%96%E5%B0%81%E5%BD%95%E5%8F%96%E9%80%9A%E7%9F%A5%E4%B9%A6' },
    { id: 'bd-2', rank: 2, title: '梅雨季节多防霉防潮小妙招', score: '411万', trend: 'up', desc: '教你如何利用活性炭、苏打粉和除湿盒快速解决梅雨季节墙壁发霉和衣物潮湿问题。', category: '生活', url: 'https://www.baidu.com/s?wd=%E6%A2%85%E9%9B%A8%E5%B0%8F%E5%A6%99%E6%8B%9B' },
    { id: 'bd-3', rank: 3, title: '中国女排夺得分站赛冠军', score: '389万', trend: 'hot', desc: '女排姑娘们在激烈的五局鏖战中以3-2艰难战胜强敌，成功捧得本站赛事桂冠。', category: '体育', url: 'https://www.baidu.com/s?wd=%E4%B8%8D%E5%9B%BD%E5%A5%B3%E6%8E%92' },
    { id: 'bd-4', rank: 4, title: '全新智能生态OS正式发布', score: '335万', trend: 'new', desc: '该系统主打万物互联，支持手机、电视、平板、车机等多终端无缝协同运行。', category: '科技', url: 'https://www.baidu.com/s?wd=%E6%99%BA%E8%83%BD%E7%94%9F%E6%80%81OS' },
    { id: 'bd-5', rank: 5, title: '多地夜市经济火爆出圈', score: '298万', trend: 'normal', desc: '创意夜市结合非遗民俗展演与潮流文创，成为拉动夜间消费和文旅新增长点。', category: '社会', url: 'https://www.baidu.com/s?wd=%E5%A4%9C%E5%B8%82%E7%BB%8F%E6%B5%8E' },
    { id: 'bd-6', rank: 6, title: '国产商业大飞机商业航线增新', score: '265万', trend: 'up', desc: '国产C919大型客机开启第三条商业定期航线运营，标志着国产大飞机正加速步入常态化商业运营。', category: '交通', url: 'https://www.baidu.com/s?wd=%E5%9B%BD%E4%BA%A7%E5%95%86%E4%B8%9A%E5%A4%A7%E9%A3%9E%E6%9C%BA' },
    { id: 'bd-7', rank: 7, title: '端午节吃粽子的由来与禁忌', score: '211万', trend: 'normal', desc: '专家解读吃粽子的传统文化内涵，并提醒肠胃虚弱或有特定慢性病的人群应适量食用。', category: '科普', url: 'https://www.baidu.com/s?wd=%E5%90%83%E7%B2%BD%E5%AD%90%E7%A6%81%E5%BF%8C' },
    { id: 'bd-8', rank: 8, title: '大熊猫双胞胎迎来周岁生日', score: '180万', trend: 'up', desc: '动物园为大熊猫兄弟举办了隆重的周岁庆生派对，定制了美味的特制冰蛋糕。', category: '趣闻', url: 'https://www.baidu.com/s?wd=%E5%A4%A7%E7%86%8A%E7%8C%AB%E5%8F%8C%E8%83%9E%E8%83%8E' },
    { id: 'bd-9', rank: 9, title: '暑期兼职求职谨防避坑指南', score: '142万', trend: 'down', desc: '防范“套路贷”、“刷单诈骗”及高额培训费陷阱，保障学生群体的合法兼职权益。', category: '指南', url: 'https://www.baidu.com/s?wd=%E6%9A%91%E6%9C%9F%E5%85%BC%E8%81%8C%E9%81%BF%E5%9D%91' },
    { id: 'bd-10', rank: 10, title: '新能源超充站实现全省覆盖', score: '110万', trend: 'new', desc: '全省高速公路服务区全面实现超级充电桩建设全覆盖，实现充电10分钟，续航400公里。', category: '科技', url: 'https://www.baidu.com/s?wd=%E8%B6%85%E5%85%85%E7%AB%99%E8%A6%86%E7%9B%96' },
  ]
}

// Active States
const currentSource = ref<SourceId>('weibo')
const activeItems = computed(() => mockData[currentSource.value])
const selectedIndex = ref(0)
const searchQuery = ref('')
const isRefreshing = ref(false)

const currentSourceConfig = computed(() => {
  return (sources.find(s => s.id === currentSource.value) || sources[0]) as SourceConfig
})

// Filtered list (used for 2x4 search)
const filteredItems = computed(() => {
  if (!searchQuery.value.trim()) return activeItems.value
  return activeItems.value.filter(item =>
    item.title.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
    (item.desc && item.desc.toLowerCase().includes(searchQuery.value.toLowerCase())) ||
    (item.category && item.category.toLowerCase().includes(searchQuery.value.toLowerCase()))
  )
})

const currentSelectedProduct = computed<HotItem>(() => {
  const items = filteredItems.value
  if (items.length === 0) {
    return { id: 'empty', rank: 0, title: '暂无符合条件的热搜', score: '0', trend: 'normal', desc: '请输入其他关键字重新搜索。' }
  }
  if (selectedIndex.value >= items.length) {
    selectedIndex.value = 0
  }
  return (items[selectedIndex.value] || items[0]) as HotItem
})

// Simulated Hotness Chart Path (SVG)
const chartPath = computed(() => {
  // Generate a wavy chart path based on item score seed
  const item = currentSelectedProduct.value
  if (!item || item.id === 'empty') return 'M 10 70 Q 50 70, 90 70 T 290 70'
  
  // Deterministic random numbers based on title string hash
  const hash = item.title.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  const points: { x: number; y: number }[] = []
  const steps = 6
  const width = 280
  const height = 90
  
  for (let i = 0; i <= steps; i++) {
    const x = (width / steps) * i + 10
    const randomOffset = ((hash * (i + 1)) % 37) / 37
    // Create realistic curves (increasing, peaking, decaying or stable)
    let baseHeight = height * 0.7
    if (i === 1) baseHeight = height * 0.55
    if (i === 3 || i === 4) baseHeight = height * 0.25
    if (i === 5) baseHeight = height * 0.4
    
    const y = baseHeight + (randomOffset * 25 - 12)
    points.push({ x, y })
  }
  
  // Construct cubic bezier path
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

// Refresh simulator
function handleRefresh() {
  if (isRefreshing.value) return
  isRefreshing.value = true
  setTimeout(() => {
    // Shuffle slightly to show change
    const currentList = mockData[currentSource.value]
    // Rotate items
    const [first, ...rest] = currentList
    if (first) {
      mockData[currentSource.value] = [...rest, first]
      // Recalculate ranks
      mockData[currentSource.value].forEach((item, index) => {
        item.rank = index + 1
      })
    }
    isRefreshing.value = false
  }, 800)
}

// 1x2 Horizontal and Vertical Single Headline Ticker
const tickerIndex = ref(0)
let tickerInterval: number | null = null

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

watch(currentSource, () => {
  tickerIndex.value = 0
})

// Drag and Click safety logic
const pointerStart = ref<{ x: number; y: number } | null>(null)
const hasDragged = ref(false)
const dragClickThreshold = 6

function handlePointerDown(event: PointerEvent) {
  if (event.button !== 0) return
  pointerStart.value = { x: event.clientX, y: event.clientY }
  hasDragged.value = false
}

function handlePointerMove(event: PointerEvent) {
  if (!pointerStart.value) return
  const dist = Math.hypot(
    event.clientX - pointerStart.value.x,
    event.clientY - pointerStart.value.y,
  )
  if (dist > dragClickThreshold) {
    hasDragged.value = true
  }
}

function handleSelectSource(sourceId: SourceId) {
  if (hasDragged.value) return
  currentSource.value = sourceId
}

function handleItemClick(index: number, url?: string) {
  if (hasDragged.value) return
  selectedIndex.value = index
  
  // For small layouts, clicking the item directly navigates or opens detail popup
  if (props.layoutSize !== '2x4' && url) {
    window.open(url, '_blank')
  }
}

// Popup detail for standard (2x2, 2x1) layout when clicking detail button
const showPopupModal = ref(false)
const popupItem = ref<HotItem | null>(null)

function handleOpenPopup(item: HotItem) {
  if (hasDragged.value) return
  popupItem.value = item
  showPopupModal.value = true
}

function handleSearch(item: HotItem) {
  if (!item.url) return
  window.open(item.url, '_blank')
}

// Cycle sources for 1x1 ticker layout
function cycleSource() {
  const currentIdx = sources.findIndex(s => s.id === currentSource.value)
  const nextIdx = (currentIdx + 1) % sources.length
  currentSource.value = sources[nextIdx]!.id
}

onMounted(() => {
  startTicker()
})

onUnmounted(() => {
  stopTicker()
})
</script>

<template>
  <div class="hotlist-widget-shell" :class="`hotlist-widget-shell-${layoutSize}`">
    <div
      class="hotlist-widget"
      :class="[`hotlist-widget-${layoutSize}`]"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
    >
    <!-- Layout 1x1: Mini square -->
    <div v-if="layoutSize === '1x1'" class="tile-1x1" @click="cycleSource">
      <div class="mini-header" :style="{ color: currentSourceConfig.color }">
        <span class="mini-icon">{{ currentSourceConfig.icon }}</span>
        <span class="mini-brand">{{ currentSourceConfig.name.slice(0, 2) }}</span>
      </div>
      <div class="mini-body">
        <span class="mini-badge" :style="{ backgroundColor: currentSourceConfig.color }">1</span>
        <div class="mini-title-wrap">
          <p class="mini-title" :title="activeItems[0]?.title">
            {{ activeItems[0]?.title }}
          </p>
        </div>
      </div>
    </div>

    <!-- Layout 1x2: Horizontal banner -->
    <div v-else-if="layoutSize === '1x2'" class="tile-1x2">
      <div class="source-strip">
        <span 
          v-for="s in sources" 
          :key="s.id" 
          class="strip-tab"
          :class="{ active: currentSource === s.id }"
          :style="{ color: currentSource === s.id ? s.color : '' }"
          @click="handleSelectSource(s.id)"
        >
          {{ s.name.slice(0, 2) }}
        </span>
      </div>
      <div class="ticker-content" @click="handleItemClick(tickerIndex, activeItems[tickerIndex]?.url)">
        <span class="rank-num text-orange-500 font-bold">#{{ tickerIndex + 1 }}</span>
        <Transition name="slide-up" mode="out-in">
          <span :key="tickerIndex" class="ticker-text">
            {{ activeItems[tickerIndex]?.title }}
          </span>
        </Transition>
        <span class="ticker-badge" :class="activeItems[tickerIndex]?.trend">
          {{ activeItems[tickerIndex]?.score }}
        </span>
      </div>
    </div>

    <!-- Layout 2x1: Vertical narrow -->
    <div v-else-if="layoutSize === '2x1'" class="tile-2x1">
      <div class="tile-header">
        <span class="title-text">今日热榜</span>
        <div class="mini-tabs">
          <span 
            v-for="s in sources" 
            :key="s.id"
            class="mini-tab-dot"
            :class="{ active: currentSource === s.id }"
            :style="{ backgroundColor: s.color }"
            :title="s.name"
            @click="handleSelectSource(s.id)"
          ></span>
        </div>
      </div>
      <div class="items-list scrollable-container">
        <div 
          v-for="(item, index) in activeItems.slice(0, 5)" 
          :key="item.id"
          class="simple-item"
          @click="handleItemClick(index, item.url)"
        >
          <span class="item-rank" :class="`rank-${index + 1}`">{{ index + 1 }}</span>
          <span class="item-title-text">{{ item.title }}</span>
        </div>
      </div>
    </div>

    <!-- Layout 2x2: Standard Widget -->
    <div v-else-if="layoutSize === '2x2'" class="tile-2x2">
      <div class="tile-header flex-header">
        <div class="tabs-container">
          <button 
            v-for="s in sources" 
            :key="s.id"
            class="tab-btn"
            :class="{ active: currentSource === s.id }"
            :style="currentSource === s.id ? { borderColor: s.color, color: s.color } : {}"
            @click="handleSelectSource(s.id)"
          >
            {{ s.name.slice(0, 2) }}
          </button>
        </div>
        <button 
          class="action-icon-btn" 
          :class="{ rotating: isRefreshing }"
          @click="handleRefresh"
          title="刷新数据"
        >
          <span class="material-symbols-outlined">sync</span>
        </button>
      </div>

      <div class="scroll-list scrollable-container">
        <div 
          v-for="(item, index) in activeItems" 
          :key="item.id"
          class="feed-item"
          @click="handleOpenPopup(item)"
        >
          <div class="item-left">
            <span class="item-rank-badge" :class="`rank-${index + 1}`">{{ index + 1 }}</span>
            <span class="item-headline">{{ item.title }}</span>
          </div>
          <div class="item-right">
            <span class="item-score-text">{{ item.score }}</span>
            <span class="trend-indicator-dot" :class="item.trend"></span>
          </div>
        </div>
      </div>
    </div>

    <!-- Layout 2x4: Large interactive panel -->
    <div v-else-if="layoutSize === '2x4'" class="tile-2x4">
      <div class="split-left-panel">
        <div class="left-panel-header">
          <div class="tabs-row">
            <button 
              v-for="s in sources" 
              :key="s.id"
              class="tab-btn-pill"
              :class="{ active: currentSource === s.id }"
              :style="currentSource === s.id ? { backgroundColor: s.color, boxShadow: `0 4px 12px ${s.color}44` } : {}"
              @click="handleSelectSource(s.id)"
            >
              {{ s.name }}
            </button>
          </div>
          <div class="search-row">
            <div class="search-input-wrapper">
              <span class="material-symbols-outlined search-lens">search</span>
              <input 
                v-model="searchQuery" 
                type="text" 
                placeholder="搜索榜单关键字..."
                class="search-bar-input"
              />
              <span 
                v-if="searchQuery" 
                class="material-symbols-outlined clear-btn"
                @click="searchQuery = ''"
              >close</span>
            </div>
            <button 
              class="action-icon-btn outline"
              :class="{ rotating: isRefreshing }"
              @click="handleRefresh"
            >
              <span class="material-symbols-outlined">sync</span>
            </button>
          </div>
        </div>

        <div class="scroll-list-2x4 scrollable-container">
          <div 
            v-for="(item, index) in filteredItems" 
            :key="item.id"
            class="feed-item-2x4"
            :class="{ selected: selectedIndex === index }"
            @click="handleItemClick(index)"
          >
            <div class="left-col">
              <span class="item-rank-badge" :class="`rank-${item.rank}`">{{ item.rank }}</span>
              <span class="item-headline">{{ item.title }}</span>
            </div>
            <div class="right-col">
              <span v-if="item.category" class="cat-badge">{{ item.category }}</span>
              <span class="trend-icon" :class="item.trend">
                <template v-if="item.trend === 'up'">▲</template>
                <template v-else-if="item.trend === 'down'">▼</template>
                <template v-else-if="item.trend === 'new'">NEW</template>
                <template v-else-if="item.trend === 'hot'">HOT</template>
                <template v-else>-</template>
              </span>
            </div>
          </div>
          <div v-if="filteredItems.length === 0" class="empty-state">
            暂无搜索结果
          </div>
        </div>
      </div>

      <!-- Right detail side of 2x4 layout -->
      <div class="split-right-panel" :style="{ '--brand-color': currentSourceConfig.color }">
        <div class="detail-header-card">
          <span class="source-tag" :style="{ backgroundColor: currentSourceConfig.bgColor, color: currentSourceConfig.color }">
            {{ currentSourceConfig.name }}
          </span>
          <h3 class="detail-title">
            {{ currentSelectedProduct.title }}
          </h3>
          <div class="detail-meta">
            <span class="meta-item">
              <span class="material-symbols-outlined">analytics</span>
              热度指数: <strong>{{ currentSelectedProduct.score }}</strong>
            </span>
            <span v-if="currentSelectedProduct.category" class="meta-item">
              <span class="material-symbols-outlined">folder</span>
              分类: {{ currentSelectedProduct.category }}
            </span>
          </div>
        </div>

        <div class="detail-body-card scrollable-container">
          <h4 class="section-title">今日速递</h4>
          <p class="detail-desc">
            {{ currentSelectedProduct.desc || '该热搜话题目前暂无详细说明。点击下方搜索引擎可快速浏览该话题的实时进展与全网网民评论。' }}
          </p>

          <h4 class="section-title chart-title">
            热度指数变动趋势
            <span class="trend-pill" :class="currentSelectedProduct.trend">
              {{ currentSelectedProduct.trend.toUpperCase() }}
            </span>
          </h4>
          <div class="trend-chart-box">
            <svg viewBox="0 0 300 100" class="sparkline-svg">
              <defs>
                <linearGradient id="gradient-chart" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" :stop-color="currentSourceConfig.color" stop-opacity="0.3"/>
                  <stop offset="100%" :stop-color="currentSourceConfig.color" stop-opacity="0"/>
                </linearGradient>
              </defs>
              <!-- Sparkline path -->
              <path 
                :d="chartPath" 
                fill="none" 
                :stroke="currentSourceConfig.color" 
                stroke-width="2.5" 
                stroke-linecap="round"
              />
              <!-- Filled area -->
              <path 
                :d="`${chartPath} L 290 100 L 10 100 Z`" 
                fill="url(#gradient-chart)" 
              />
            </svg>
            <div class="chart-timeline">
              <span>08:00</span>
              <span>12:00</span>
              <span>16:00</span>
              <span>20:00</span>
            </div>
          </div>
        </div>

        <div class="detail-footer">
          <button 
            class="action-search-btn"
            :style="{ backgroundColor: currentSourceConfig.color }"
            @click="handleSearch(currentSelectedProduct)"
            :disabled="currentSelectedProduct.id === 'empty'"
          >
            <span class="material-symbols-outlined">open_in_new</span>
            <span>查看原网页</span>
          </button>
        </div>
      </div>
    </div>
    </div>

    <span class="hotlist-widget-label">{{ title }}</span>

    <!-- Detail popup modal for standard 2x2 layout -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="showPopupModal && popupItem" class="hotlist-popup-overlay" @click.self="showPopupModal = false">
          <div class="hotlist-popup-card" :style="{ '--popup-theme': currentSourceConfig.color }">
            <div class="popup-header">
              <span class="popup-source-pill" :style="{ backgroundColor: currentSourceConfig.bgColor, color: currentSourceConfig.color }">
                {{ currentSourceConfig.name }} #{{ popupItem.rank }}
              </span>
              <button class="close-btn" @click="showPopupModal = false">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
            <div class="popup-body">
              <h3 class="popup-title">{{ popupItem.title }}</h3>
              <div class="popup-score">
                <span class="material-symbols-outlined">local_fire_department</span>
                <span>全网指数: <strong>{{ popupItem.score }}</strong></span>
              </div>
              <p class="popup-desc">
                {{ popupItem.desc || '暂无更多详情。您可以点击下方按钮，直接在对应平台查看最实时完整的讨论内容。' }}
              </p>
            </div>
            <div class="popup-footer">
              <button class="popup-search-btn" @click="handleSearch(popupItem)">
                去网页查看详情
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.hotlist-widget-shell {
  --tile-scale: 0.9;
  --icon-base-w: var(--icon-unit-size, 88px);
  --icon-base-h: 88px;
  --icon-w: calc(var(--icon-base-w) * var(--tile-scale));
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
  --col-w: calc((100cqw - (var(--col-num) + 1) * var(--grid-row-gap)) / var(--col-num));
  --widget-w-2: calc(1 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-w-4: calc(3 * (var(--col-w) + var(--grid-row-gap)) + var(--icon-w));
  --widget-h-2: calc(1 * (var(--icon-base-h) + var(--grid-row-gap)) + var(--icon-w));

  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: start;
}

.hotlist-widget-shell-1x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--icon-w);
}
.hotlist-widget-shell-1x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--icon-w);
}
.hotlist-widget-shell-2x1 {
  --tile-w: var(--icon-w);
  --tile-h: var(--widget-h-2);
}
.hotlist-widget-shell-2x2 {
  --tile-w: var(--widget-w-2);
  --tile-h: var(--widget-h-2);
}
.hotlist-widget-shell-2x4 {
  --tile-w: var(--widget-w-4);
  --tile-h: var(--widget-h-2);
}

.hotlist-widget {
  width: var(--tile-w) !important;
  height: var(--tile-h) !important;
  border-radius: var(--widget-radius-2x2, 32px);
  background: rgba(20, 24, 33, 0.45);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #ffffff;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  overflow: hidden;
  box-sizing: border-box;
  user-select: none;
  display: flex;
  flex-direction: column;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.hotlist-widget:hover {
  border-color: rgba(255, 255, 255, 0.12);
  transform: translateY(-1px);
}

.hotlist-widget-1x1 {
  border-radius: var(--widget-radius-1x1, 18.4px) !important;
}
.hotlist-widget-1x2 {
  border-radius: var(--widget-radius-1x2, 28px) !important;
}
.hotlist-widget-2x1 {
  border-radius: var(--widget-radius-2x1, 30px) !important;
}
.hotlist-widget-2x2 {
  border-radius: var(--widget-radius-2x2, 32px) !important;
}
.hotlist-widget-2x4 {
  border-radius: var(--widget-radius-2x4, 32px) !important;
}

/* Custom Scrollbar */
.scrollable-container {
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
}
.scrollable-container::-webkit-scrollbar {
  width: 4px;
}
.scrollable-container::-webkit-scrollbar-track {
  background: transparent;
}
.scrollable-container::-webkit-scrollbar-thumb {
  background-color: rgba(255, 255, 255, 0.15);
  border-radius: 4px;
}
.scrollable-container::-webkit-scrollbar-thumb:hover {
  background-color: rgba(255, 255, 255, 0.3);
}

/* General Layout helpers & animations */
.rotating {
  animation: rotation 800ms linear infinite;
}
@keyframes rotation {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* Rank colors */
.rank-1 { background-color: #ff3b30 !important; color: #fff !important; }
.rank-2 { background-color: #ff9500 !important; color: #fff !important; }
.rank-3 { background-color: #ffcc00 !important; color: #111 !important; }

/* 1x1 Mini Layout */
.tile-1x1 {
  width: 100%;
  height: 100%;
  padding: 8px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  cursor: pointer;
}
.tile-1x1:hover {
  background: rgba(255, 255, 255, 0.04);
}
.mini-header {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
}
.mini-icon {
  font-size: 12px;
}
.mini-body {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  margin-bottom: 4px;
}
.mini-badge {
  font-size: 9px;
  padding: 0 4px;
  border-radius: 4px;
  font-weight: bold;
}
.mini-title-wrap {
  flex: 1;
  overflow: hidden;
}
.mini-title {
  font-size: 10.5px;
  line-height: 1.3;
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.88);
}

/* 1x2 Horizontal Layout */
.tile-1x2 {
  width: 100%;
  height: 100%;
  padding: 0 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.source-strip {
  display: flex;
  flex-direction: column;
  gap: 2px;
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  padding-right: 8px;
}
.strip-tab {
  font-size: 9px;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  font-weight: 600;
  text-align: center;
  transition: all 200ms;
}
.strip-tab.active {
  transform: scale(1.1);
}
.ticker-content {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: hidden;
  cursor: pointer;
  height: 100%;
}
.ticker-text {
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  color: rgba(255, 255, 255, 0.9);
}
.ticker-text:hover {
  text-decoration: underline;
}
.ticker-badge {
  font-size: 9px;
  padding: 2px 6px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
  flex-shrink: 0;
}
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.3s ease;
}
.slide-up-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* 2x1 Narrow Layout */
.tile-2x1 {
  width: 100%;
  height: 100%;
  padding: 10px;
  display: flex;
  flex-direction: column;
}
.tile-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  flex-shrink: 0;
}
.title-text {
  font-size: 12px;
  font-weight: bold;
  color: rgba(255, 255, 255, 0.7);
}
.mini-tabs {
  display: flex;
  gap: 4px;
}
.mini-tab-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  opacity: 0.4;
  cursor: pointer;
  transition: all 200ms;
}
.mini-tab-dot.active {
  opacity: 1;
  transform: scale(1.3);
}
.items-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.simple-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 4px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 200ms;
}
.simple-item:hover {
  background: rgba(255, 255, 255, 0.05);
}
.item-rank {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: bold;
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
  flex-shrink: 0;
}
.item-title-text {
  font-size: 11.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: rgba(255, 255, 255, 0.85);
}

/* 2x2 Standard Layout */
.tile-2x2 {
  width: 100%;
  height: 100%;
  padding: 12px;
  display: flex;
  flex-direction: column;
}
.flex-header {
  gap: 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  padding-bottom: 8px;
}
.tabs-container {
  display: flex;
  gap: 4px;
}
.tab-btn {
  background: transparent;
  border: 0;
  border-bottom: 2px solid transparent;
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  font-weight: 600;
  padding: 2px 4px;
  cursor: pointer;
  transition: all 200ms;
}
.tab-btn:hover {
  color: rgba(255, 255, 255, 0.8);
}
.tab-btn.active {
  color: #fff;
}
.action-icon-btn {
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  transition: all 200ms;
}
.action-icon-btn:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.08);
}
.scroll-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 6px;
}
.feed-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 4px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 200ms;
}
.feed-item:hover {
  background: rgba(255, 255, 255, 0.05);
}
.item-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  overflow: hidden;
}
.item-rank-badge {
  width: 18px;
  height: 18px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.7);
  font-size: 10px;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.item-headline {
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: rgba(255, 255, 255, 0.88);
}
.item-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  margin-left: 6px;
}
.item-score-text {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.4);
}
.trend-indicator-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
}
.trend-indicator-dot.up { background-color: #30d158; }
.trend-indicator-dot.down { background-color: #ff453a; }
.trend-indicator-dot.new { background-color: #bf5af2; }
.trend-indicator-dot.hot { background-color: #ff9f0a; }

/* 2x4 Layout (Large side-by-side) */
.tile-2x4 {
  width: 100%;
  height: 100%;
  display: flex;
}
.split-left-panel {
  flex: 1.2;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  height: 100%;
}
.left-panel-header {
  padding: 12px 14px 8px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.tabs-row {
  display: flex;
  gap: 6px;
}
.tab-btn-pill {
  background: rgba(255, 255, 255, 0.06);
  border: 0;
  border-radius: 20px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 11px;
  font-weight: 600;
  padding: 4px 10px;
  cursor: pointer;
  transition: all 200ms;
}
.tab-btn-pill.active {
  color: #fff;
}
.search-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
.search-input-wrapper {
  flex: 1;
  position: relative;
  display: flex;
  align-items: center;
}
.search-bar-input {
  width: 100%;
  height: 28px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(0, 0, 0, 0.2);
  color: #fff;
  padding: 0 26px;
  font-size: 11.5px;
  outline: none;
  transition: border-color 200ms;
}
.search-bar-input:focus {
  border-color: rgba(255, 255, 255, 0.25);
}
.search-lens {
  position: absolute;
  left: 6px;
  font-size: 15px;
  color: rgba(255, 255, 255, 0.3);
}
.clear-btn {
  position: absolute;
  right: 6px;
  font-size: 15px;
  color: rgba(255, 255, 255, 0.3);
  cursor: pointer;
}
.clear-btn:hover {
  color: #fff;
}
.action-icon-btn.outline {
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.scroll-list-2x4 {
  flex: 1;
  padding: 6px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.feed-item-2x4 {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 200ms;
}
.feed-item-2x4:hover {
  background: rgba(255, 255, 255, 0.04);
}
.feed-item-2x4.selected {
  background: rgba(255, 255, 255, 0.08);
}
.left-col {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  overflow: hidden;
}
.right-col {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: 6px;
}
.cat-badge {
  font-size: 9px;
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.5);
  padding: 1px 4px;
  border-radius: 4px;
}
.trend-icon {
  font-size: 9px;
  font-weight: bold;
  padding: 2px 4px;
  border-radius: 4px;
}
.trend-icon.up { color: #30d158; }
.trend-icon.down { color: #ff453a; }
.trend-icon.new { color: #bf5af2; background: rgba(191, 90, 242, 0.15); }
.trend-icon.hot { color: #ff9f0a; background: rgba(255, 159, 10, 0.15); }

.empty-state {
  text-align: center;
  color: rgba(255, 255, 255, 0.35);
  font-size: 12px;
  padding: 20px 0;
}

/* Split Right detail side of 2x4 layout */
.split-right-panel {
  flex: 1;
  background: rgba(0, 0, 0, 0.15);
  display: flex;
  flex-direction: column;
  height: 100%;
}
.detail-header-card {
  padding: 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.source-tag {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: bold;
}
.detail-title {
  font-size: 13.5px;
  font-weight: 600;
  margin: 8px 0;
  line-height: 1.4;
  color: #fff;
}
.detail-meta {
  display: flex;
  gap: 12px;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.4);
  align-items: center;
}
.meta-item {
  display: flex;
  align-items: center;
  gap: 3px;
}
.meta-item .material-symbols-outlined {
  font-size: 12px;
}
.detail-body-card {
  flex: 1;
  padding: 12px 14px;
}
.section-title {
  font-size: 11px;
  font-weight: bold;
  color: rgba(255, 255, 255, 0.4);
  margin: 0 0 6px 0;
  letter-spacing: 0.5px;
}
.detail-desc {
  font-size: 11.5px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 16px;
}
.chart-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.trend-pill {
  font-size: 9px;
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.7);
}
.trend-pill.up { color: #30d158; background: rgba(48, 209, 88, 0.1); }
.trend-pill.down { color: #ff453a; background: rgba(255, 69, 58, 0.1); }
.trend-pill.hot { color: #ff9f0a; background: rgba(255, 159, 10, 0.1); }
.trend-pill.new { color: #bf5af2; background: rgba(191, 90, 242, 0.1); }

.trend-chart-box {
  width: 100%;
  height: 110px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  padding: 8px;
  box-sizing: border-box;
}
.sparkline-svg {
  width: 100%;
  height: 75px;
  overflow: visible;
}
.chart-timeline {
  display: flex;
  justify-content: space-between;
  font-size: 9px;
  color: rgba(255, 255, 255, 0.25);
  margin-top: 4px;
  padding: 0 8px;
}
.detail-footer {
  padding: 10px 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}
.action-search-btn {
  width: 100%;
  height: 32px;
  border-radius: 8px;
  border: 0;
  color: #fff;
  font-size: 11px;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: opacity 200ms;
}
.action-search-btn:hover:not(:disabled) {
  opacity: 0.9;
}
.action-search-btn:disabled {
  background-color: rgba(255, 255, 255, 0.08) !important;
  color: rgba(255, 255, 255, 0.2);
  cursor: not-allowed;
}
.action-search-btn .material-symbols-outlined {
  font-size: 14px;
}

/* Modal Popup details for standard layouts */
.hotlist-popup-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hotlist-popup-card {
  width: 90%;
  max-width: 400px;
  background: rgb(24, 28, 38);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 20px 40px rgba(0,0,0,0.5);
  color: #fff;
  font-family: inherit;
}
.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.popup-source-pill {
  font-size: 11px;
  font-weight: bold;
  padding: 3px 10px;
  border-radius: 12px;
}
.close-btn {
  background: transparent;
  border: 0;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.close-btn:hover {
  color: #fff;
}
.popup-body {
  margin-bottom: 24px;
}
.popup-title {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
  margin: 0 0 10px 0;
}
.popup-score {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--popup-theme);
  margin-bottom: 14px;
}
.popup-score .material-symbols-outlined {
  font-size: 14px;
}
.popup-desc {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  line-height: 1.6;
}
.popup-footer {
  display: flex;
  justify-content: flex-end;
}
.popup-search-btn {
  background: var(--popup-theme);
  border: 0;
  border-radius: 8px;
  color: #fff;
  padding: 8px 16px;
  font-size: 12px;
  font-weight: bold;
  cursor: pointer;
  transition: opacity 150ms;
}
.popup-search-btn:hover {
  opacity: 0.9;
}

/* Modal Fade transition */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 200ms ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
