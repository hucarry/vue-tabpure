<script setup lang="ts">
import WidgetPanel from '../../../components/itab/WidgetPanel.vue'
import type { usePomodoroEngine } from '../composables/usePomodoroEngine'

const props = defineProps<{
  show: boolean
  engine: ReturnType<typeof usePomodoroEngine>
}>()

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
}>()

const {
  history,
  todayCompletedCount,
  inputFocusTime,
  inputRestTime,
  saveSettingsAction,
} = props.engine
</script>

<template>
  <WidgetPanel
    :show="props.show"
    title="番茄时钟设置与统计"
    type="horizontal"
    @update:show="emit('update:show', $event)"
  >
    <main class="modal-layout">
      <!-- Left pane: Settings -->
      <section class="modal-left-pane">
        <h3 class="pane-title">时长设置</h3>
        <div class="form-group">
          <label class="form-label">专注时长 (分钟)</label>
          <input
            v-model.number="inputFocusTime"
            type="number"
            min="1"
            max="120"
            class="form-input"
          />
        </div>
        <div class="form-group">
          <label class="form-label">休息时长 (分钟)</label>
          <input
            v-model.number="inputRestTime"
            type="number"
            min="1"
            max="60"
            class="form-input"
          />
        </div>
        <button class="save-btn" type="button" @click="saveSettingsAction">保存配置</button>
      </section>

      <!-- Right pane: Stats & History -->
      <section class="modal-right-pane">
        <div class="stats-overview">
          <div class="stat-card">
            <span class="stat-num">{{ todayCompletedCount }}</span>
            <span class="stat-lbl">今日完成 (个)</span>
          </div>
          <div class="stat-card">
            <span class="stat-num">{{ history.length }}</span>
            <span class="stat-lbl">历史总计 (个)</span>
          </div>
        </div>

        <h3 class="pane-title history-title">专注历史记录</h3>
        <div class="history-list">
          <div
            v-for="record in history.slice(0, 15)"
            :key="record.id"
            class="history-row"
          >
            <div class="record-meta">
              <span class="record-date">{{ record.date }}</span>
              <span class="record-time">{{ record.time }}</span>
            </div>
            <span class="record-duration">+{{ record.duration }} 分钟</span>
          </div>
          <div v-if="history.length === 0" class="empty-history">
            暂无历史专注记录，开始您的第一个番茄钟吧！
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
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.pane-title {
  font-size: 14px;
  font-weight: 700;
  color: #334155;
  margin: 0 0 12px 0;
}
.history-title {
  margin-top: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.form-label {
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
}
.form-input {
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 13px;
  outline: none;
}
.form-input:focus {
  border-color: #ef4444;
}

.save-btn {
  background: #ef4444;
  color: #fff;
  border: 0;
  border-radius: 8px;
  padding: 10px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  margin-top: 8px;
}
.save-btn:hover {
  background: #dc2626;
}

.stats-overview {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.stat-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.stat-num {
  font-size: 24px;
  font-weight: 800;
  color: #ef4444;
}
.stat-lbl {
  font-size: 11px;
  color: #64748b;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
  overflow-y: auto;
}
.history-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 12px;
}
.record-meta {
  display: flex;
  gap: 8px;
  color: #64748b;
}
.record-duration {
  font-weight: 700;
  color: #10b981;
}
.empty-history {
  text-align: center;
  color: #94a3b8;
  font-size: 12px;
  padding: 30px 0;
}
</style>
