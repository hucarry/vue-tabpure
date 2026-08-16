<script setup lang="ts">
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import type { useFinanceEngine } from '../composables/useFinanceEngine'

const props = defineProps<{
  show: boolean
  engine: ReturnType<typeof useFinanceEngine>
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
}>()

const {
  watchlist,
  apiSource,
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
} = props.engine
</script>

<template>
  <WidgetPanel
    :show="props.show"
    title="自选股与基金管理"
    type="horizontal"
    @update:show="emit('update:show', $event)"
  >
    <main class="modal-layout">
      <!-- Left pane: Add form -->
      <section class="modal-left-pane">
        <div class="api-source-config">
          <h3 class="pane-title">行情数据源</h3>
          <div class="form-group">
            <select v-model="apiSource" class="form-select">
              <option value="simulated">模拟数据 (本地随机生成)</option>
              <option value="tencent">腾讯财经 API (实时数据)</option>
              <option value="sina">新浪财经 API (实时数据)</option>
            </select>
          </div>
        </div>

        <div class="pane-divider"></div>

        <div class="add-form">
          <h3 class="pane-title">新增自选</h3>
          <div class="form-group suggestion-container">
            <label class="form-label">名称</label>
            <input
              v-model="newItemName"
              type="text"
              placeholder="简称 (如: 腾讯控股)"
              class="form-input"
              @focus="showSuggestions = true"
              @blur="handleBlur"
            />
            <div v-if="showSuggestions && suggestions.length > 0" class="search-suggestions">
              <div
                v-for="item in suggestions"
                :key="item.symbol"
                class="suggestion-item"
                @mousedown="selectSuggestion(item)"
              >
                <span class="suggest-name">{{ item.name }}</span>
                <span class="suggest-code">{{ item.code }}</span>
                <span class="suggest-tag" :class="item.type">{{
                  item.type === 'stock' ? '股' : '基'
                }}</span>
              </div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">代码</label>
            <input
              v-model="newItemCode"
              type="text"
              placeholder="代码 (如: 00700)"
              class="form-input"
            />
          </div>
          <div class="form-group">
            <label class="form-label">类型</label>
            <select v-model="newItemType" class="form-select">
              <option value="stock">股票</option>
              <option value="fund">基金</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">当前价</label>
            <input
              v-model.number="newItemPrice"
              type="number"
              step="0.01"
              placeholder="当前价"
              class="form-input"
            />
          </div>
          <button class="add-submit-btn" type="button" @click="addItem">添加至自选</button>
        </div>
      </section>

      <!-- Right pane: Manager list -->
      <section class="modal-right-pane">
        <div class="watchlist-manager">
          <h3 class="pane-title">我的自选 ({{ watchlist.length }})</h3>
          <div class="manager-list">
            <TransitionGroup name="widget-list">
              <div v-for="item in watchlist" :key="item.id" class="manager-item">
                <div class="item-info">
                  <span class="item-name">{{ item.name }}</span>
                  <span class="item-code">{{ item.code }}</span>
                  <span class="item-tag" :class="item.type">{{
                    item.type === 'stock' ? '股票' : '基金'
                  }}</span>
                </div>
                <div class="item-actions">
                  <span class="item-price">{{ item.price }}</span>
                  <button class="del-btn" type="button" @click="removeItem(item.id)">
                    <span class="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </div>
            </TransitionGroup>
            <div v-if="watchlist.length === 0" class="empty-manager">
              列表为空，请在左侧添加您的自选股或基金。
            </div>
          </div>
        </div>
      </section>
    </main>
  </WidgetPanel>
</template>

<style scoped>
.modal-layout {
  display: grid;
  grid-template-columns: 1.1fr 1.3fr;
  height: 100%;
  box-sizing: border-box;
}

.modal-left-pane {
  border-right: 1px solid #e2e8f0;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
}

.modal-right-pane {
  padding: 24px;
  overflow-y: auto;
}

.pane-title {
  font-size: 14px;
  font-weight: 700;
  color: #334155;
  margin: 0 0 12px 0;
}

.pane-divider {
  height: 1px;
  background: #e2e8f0;
  margin: 8px 0;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
}

.form-label {
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
}

.form-input,
.form-select {
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 13px;
  outline: none;
  background: #ffffff;
  color: #1e293b;
  box-sizing: border-box;
}
.form-input:focus,
.form-select:focus {
  border-color: #3b82f6;
}

.suggestion-container {
  position: relative;
}

.search-suggestions {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  z-index: 100;
  max-height: 180px;
  overflow-y: auto;
}

.suggestion-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  cursor: pointer;
  border-bottom: 1px solid #f1f5f9;
}
.suggestion-item:hover {
  background: #f8fafc;
}

.suggest-name {
  font-size: 12px;
  font-weight: 600;
  color: #1e293b;
}
.suggest-code {
  font-size: 11px;
  color: #64748b;
}
.suggest-tag {
  font-size: 10px;
  padding: 2px 4px;
  border-radius: 4px;
  font-weight: 600;
}
.suggest-tag.stock {
  background: #fee2e2;
  color: #dc2626;
}
.suggest-tag.fund {
  background: #e0f2fe;
  color: #0284c7;
}

.add-submit-btn {
  background: #3b82f6;
  color: #ffffff;
  border: 0;
  border-radius: 8px;
  padding: 10px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  width: 100%;
  margin-top: 6px;
}
.add-submit-btn:hover {
  background: #2563eb;
}

.manager-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.manager-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #ffffff;
}

.item-info {
  display: flex;
  align-items: center;
  gap: 8px;
}
.item-name {
  font-size: 13px;
  font-weight: 700;
  color: #1e293b;
}
.item-code {
  font-size: 11px;
  color: #64748b;
}
.item-tag {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 600;
}
.item-tag.stock {
  background: #fee2e2;
  color: #dc2626;
}
.item-tag.fund {
  background: #e0f2fe;
  color: #0284c7;
}

.item-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.item-price {
  font-size: 13px;
  font-weight: 700;
  color: #1e293b;
}
.del-btn {
  background: transparent;
  border: 0;
  color: #94a3b8;
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
}
.del-btn:hover {
  color: #ef4444;
}

.empty-manager {
  font-size: 12px;
  color: #94a3b8;
  text-align: center;
  padding: 40px;
}
</style>
