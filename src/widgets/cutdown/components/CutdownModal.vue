<script setup lang="ts">
import { computed, ref } from 'vue'
import WidgetDialog from '../../../components/itab/WidgetDialog.vue'
import type { CutdownEngine } from '../composables/useCutdownEngine'
import type { CutdownItem } from '../types'
import { categoryNames, repeats } from '../dates'
import EventForm from './EventForm.vue'
const props = defineProps<{ engine: CutdownEngine }>()
const {
  items,
  settings,
  activeItem,
  activeStats,
  dialog,
  status,
  removeItem,
  setActiveItem,
  stats,
} = props.engine
const tab = ref<'list' | 'edit' | 'milestones'>(items.value.length ? 'list' : 'edit')
const editing = ref<CutdownItem>()
const category = ref('')
const shown = computed(() =>
  items.value
    .filter((i) => !category.value || i.category === category.value)
    .map((item) => ({ item, result: stats(item) })),
)
function edit(item?: CutdownItem) {
  editing.value = item
  tab.value = 'edit'
}
function finish() {
  category.value = ''
  tab.value = 'list'
}
function remove(item: CutdownItem) {
  if (window.confirm(`删除“${item.title}”？`)) removeItem(item.id)
}
</script>
<template>
  <WidgetDialog v-model="dialog" size="lg" title="倒计时与纪念日">
    <div class="organizer event-manager">
      <nav>
        <button :aria-pressed="tab === 'list'" @click="tab = 'list'">
          事件列表 · {{ items.length }}</button
        ><button v-if="tab !== 'edit'" class="primary" @click="edit()">＋ 新建事件</button
        ><button
          v-if="activeStats?.nextMilestones.length"
          :aria-pressed="tab === 'milestones'"
          @click="tab = 'milestones'"
        >
          里程碑</button
        ><span role="status">{{ status }}</span>
      </nav>
      <EventForm
        v-if="tab === 'edit'"
        :engine="engine"
        :item="editing"
        @finish="finish"
        @cancel="tab = 'list'"
      />
      <template v-else-if="tab === 'list'">
        <nav>
          <select v-model="category" aria-label="筛选类型">
            <option value="">全部类型</option>
            <option v-for="(label, key) in categoryNames" :key="key" :value="key">
              {{ label }}
            </option>
          </select>
          <label
            >外观
            <select
              :value="settings.cardStyle || 'illustration'"
              @change="
                settings.cardStyle = ($event.target as HTMLSelectElement)
                  .value as typeof settings.cardStyle
              "
            >
              <option value="illustration">插画</option>
              <option value="glass">玻璃</option>
              <option value="minimal">纯色</option>
              <option value="gradient">渐变</option>
            </select></label
          >
          <label
            >轮播
            <select
              :value="settings.rotateSeconds || 0"
              @change="settings.rotateSeconds = Number(($event.target as HTMLSelectElement).value)"
            >
              <option value="0">关闭</option>
              <option v-for="n in [5, 10, 30, 60]" :value="n" :key="n">每 {{ n }} 秒</option>
            </select></label
          >
        </nav>
        <p v-if="!shown.length" class="empty">
          {{ items.length ? '该分类暂无事件' : '添加生日、考试或想要记住的日子' }}
        </p>
        <div v-for="{ item, result } in shown" :key="item.id" class="event-row">
          <button
            class="event-info"
            :aria-pressed="activeItem?.id === item.id"
            @click="setActiveItem(item.id)"
          >
            <strong>{{ item.icon }} {{ item.title }}</strong
            ><small
              >{{ result?.actualTargetDateStr ?? '日期异常' }} ·
              {{
                item.countMode === 'countup'
                  ? '正计时'
                  : (item.lunar ? '农历' : '') + repeats[item.repeat]
              }}</small
            >
          </button>
          <span v-if="result">{{
            result.isToday ? '就是今天' : `${result.prefix} ${result.diffDays} 天`
          }}</span>
          <button @click="edit(item)">编辑</button><button @click="remove(item)">删除</button>
        </div>
      </template>
      <template v-else
        ><strong>{{ activeItem?.title }}</strong>
        <div class="event-row" v-for="m in activeStats?.nextMilestones" :key="m.label">
          <b>{{ m.label }}</b
          ><span>{{ m.targetDateStr }}</span
          ><small>{{
            m.daysDiff === 0 ? '今天' : m.isAchieved ? '已达成' : `还有 ${m.daysDiff} 天`
          }}</small>
        </div></template
      >
    </div>
  </WidgetDialog>
</template>
<style scoped src="../../organizer.css"></style>
<style scoped>
.event-manager {
  padding: 18px;
  overflow: auto;
}
nav,
.event-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 15px;
}
nav span {
  margin-left: auto;
  font-size: 12px;
  color: var(--app-text-secondary);
}
.event-row {
  padding: 10px 0;
  border-bottom: 1px solid var(--app-border);
  margin: 0;
}
.event-row .event-info {
  text-align: left;
  min-width: 135px;
  flex: 1;
  display: grid;
  gap: 5px;
  overflow-wrap: anywhere;
}
.event-row small {
  color: var(--app-text-secondary);
}
.event-row b {
  flex: 1;
}
@media (max-width: 600px) {
  .event-manager {
    padding: 12px;
  }
  .event-row .event-info {
    flex-basis: 100%;
  }
  .event-row span {
    margin-right: auto;
  }
}
</style>
