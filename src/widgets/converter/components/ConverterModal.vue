<script setup lang="ts">
import { ref, computed, defineAsyncComponent } from 'vue'
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import { allToolsList } from '../converters/tools'

// Lazy load all panel components
const CalculatorPanel = defineAsyncComponent(() => import('./panels/CalculatorPanel.vue'))
const LoanPanel = defineAsyncComponent(() => import('./panels/LoanPanel.vue'))
const TaxPanel = defineAsyncComponent(() => import('./panels/TaxPanel.vue'))
const RelativePanel = defineAsyncComponent(() => import('./panels/RelativePanel.vue'))
const ExchangePanel = defineAsyncComponent(() => import('./panels/ExchangePanel.vue'))
const UppercasePanel = defineAsyncComponent(() => import('./panels/UppercasePanel.vue'))
const BmiPanel = defineAsyncComponent(() => import('./panels/BmiPanel.vue'))
const DatePanel = defineAsyncComponent(() => import('./panels/DatePanel.vue'))
const TemperaturePanel = defineAsyncComponent(() => import('./panels/TemperaturePanel.vue'))
const BasePanel = defineAsyncComponent(() => import('./panels/BasePanel.vue'))
const LengthPanel = defineAsyncComponent(() => import('./panels/LengthPanel.vue'))
const MassPanel = defineAsyncComponent(() => import('./panels/MassPanel.vue'))
const GenericUnitPanel = defineAsyncComponent(() => import('./panels/GenericUnitPanel.vue'))

const props = defineProps<{
  show: boolean
  initialTab?: string
}>()

const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
}>()

const activeTab = ref(props.initialTab || 'calculator')
const searchQuery = ref('')

const filteredTools = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return allToolsList
  return allToolsList.filter((t) => t.name.toLowerCase().includes(query))
})
</script>

<template>
  <WidgetPanel
    :show="props.show"
    title="实用转换器工具箱"
    type="horizontal"
    @update:show="emit('update:show', $event)"
  >
    <div style="padding: 24px">
      <main class="modal-layout">
        <!-- Left Sidebar: Tools list -->
        <aside class="modal-sidebar">
          <input
            v-model="searchQuery"
            class="sidebar-search"
            type="text"
            placeholder="搜索实用工具..."
          />

          <div class="sidebar-list">
            <button
              v-for="tool in filteredTools"
              :key="tool.id"
              class="sidebar-item"
              :class="{ active: activeTab === tool.id }"
              type="button"
              @click="activeTab = tool.id"
            >
              <span class="material-symbols-outlined sidebar-item-icon">{{ tool.icon }}</span>
              <span>{{ tool.name }}</span>
            </button>
          </div>
        </aside>

        <!-- Right Workspace pane -->
        <section class="modal-workspace">
          <Suspense>
            <template #default>
              <CalculatorPanel v-if="activeTab === 'calculator'" />
              <LoanPanel v-else-if="activeTab === 'loan'" />
              <TaxPanel v-else-if="activeTab === 'tax'" />
              <RelativePanel v-else-if="activeTab === 'relative'" />
              <ExchangePanel v-else-if="activeTab === 'exchange'" />
              <UppercasePanel v-else-if="activeTab === 'uppercase'" />
              <BmiPanel v-else-if="activeTab === 'bmi'" />
              <DatePanel v-else-if="activeTab === 'date'" />
              <TemperaturePanel v-else-if="activeTab === 'temp'" />
              <BasePanel v-else-if="activeTab === 'base'" />
              <LengthPanel v-else-if="activeTab === 'length'" />
              <MassPanel v-else-if="activeTab === 'mass'" />
              <GenericUnitPanel v-else-if="activeTab === 'area'" unit-type="area" />
              <GenericUnitPanel v-else-if="activeTab === 'volume'" unit-type="volume" />
              <GenericUnitPanel v-else-if="activeTab === 'time'" unit-type="time" />
              <GenericUnitPanel v-else-if="activeTab === 'speed'" unit-type="speed" />
              <GenericUnitPanel v-else-if="activeTab === 'power'" unit-type="power" />
              <GenericUnitPanel v-else-if="activeTab === 'pressure'" unit-type="pressure" />
              <GenericUnitPanel v-else-if="activeTab === 'force'" unit-type="force" />
              <GenericUnitPanel v-else-if="activeTab === 'thermal'" unit-type="thermal" />
              <GenericUnitPanel v-else-if="activeTab === 'angle'" unit-type="angle" />
            </template>
            <template #fallback>
              <div class="pane-loading">加载中...</div>
            </template>
          </Suspense>
        </section>
      </main>
    </div>
  </WidgetPanel>
</template>

<style scoped>
.modal-layout {
  flex: 1;
  display: grid;
  grid-template-columns: 240px 1fr;
  overflow: hidden;
  height: 520px;
}

/* Sidebar styling */
.modal-sidebar {
  background: #f1f5f9;
  border-right: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  padding: 16px;
  gap: 12px;
  overflow: hidden;
}

.sidebar-search {
  height: 36px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 0 12px;
  font-size: 13px;
  outline: none;
  background: #ffffff;
  transition: all 0.2s;
}

.sidebar-search:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.sidebar-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 4px;
}

.sidebar-list::-webkit-scrollbar {
  width: 4px;
}

.sidebar-list::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.15);
  border-radius: 99px;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 38px;
  border: 0;
  background: transparent;
  border-radius: 8px;
  padding: 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s;
}

.sidebar-item:hover {
  background: rgba(0, 0, 0, 0.04);
  color: #0f172a;
}

.sidebar-item.active {
  background: #2563eb;
  color: #ffffff;
}

.sidebar-item-icon {
  font-size: 18px !important;
}

/* Workspace pane styling */
.modal-workspace {
  background: #ffffff;
  overflow-y: auto;
  padding: 24px;
}

.pane-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  font-size: 14px;
  color: #64748b;
}
</style>
