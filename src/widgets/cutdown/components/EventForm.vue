<script setup lang="ts">
import { computed, ref } from 'vue'
import type { CutdownEngine } from '../composables/useCutdownEngine'
import { categoryNames, formatDateYMD, lunarOf, modes, parseDate, repeats } from '../dates'
import type { CutdownItem, CutdownCategory } from '../types'
import { illustrationOptions, PRESET_TEMPLATES, themeOptions } from '../presets'
import { createUniqueId } from '../../../utils/id'
import { setWidgetIndexedDbValue } from '../../../utils/widgetIndexedDb'
import CutdownIllustration from './CutdownIllustration.vue'
const props = defineProps<{ engine: CutdownEngine; item?: CutdownItem }>()
const emit = defineEmits<{ finish: []; cancel: [] }>()
const draft = ref<CutdownItem>(
  props.item
    ? { ...props.item }
    : {
        id: '',
        createdAt: Date.now(),
        title: '',
        targetDate: props.engine.today.value,
        countMode: 'countdown',
        repeat: 'none',
        category: 'custom',
        theme: 'blue',
        illustration: 'custom-calendar',
      },
)
const photo = ref<File>()
const fileInput = ref<HTMLInputElement>()
const error = ref('')
const busy = ref(false)
const lunar = computed(() => {
  const date = parseDate(draft.value.targetDate)
  return date ? lunarOf(date) : null
})
const preview = computed(() => props.engine.stats(draft.value))
function categoryChanged(category: CutdownCategory) {
  const isBirthday = category === 'birthday'
  Object.assign(draft.value, {
    countMode: category === 'love' ? 'countup' : 'countdown',
    repeat: isBirthday || category === 'holiday' ? 'yearly' : 'none',
    illustration: isBirthday
      ? 'special-cake'
      : category === 'holiday'
        ? 'special-star'
        : illustrationOptions.find((g) => g.category === category)?.items[0]?.id,
    lunar: false,
  })
}
function applyPreset(event: Event) {
  const index = (event.target as HTMLSelectElement).selectedIndex - 1
  const preset = PRESET_TEMPLATES[index]
  if (!preset) return
  const { dateOffsetDays, annualAnchor, ...values } = preset
  const date = new Date()
  date.setDate(date.getDate() + dateOffsetDays)

  Object.assign(draft.value, {
    ...values,
    targetDate: annualAnchor ?? formatDateYMD(date),
    color: undefined,
    lunar: preset.lunar ?? false,
  })
}
function upload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  error.value = ''
  photo.value = undefined
  if (!file) return
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024) {
    error.value = '请选择 2 MB 以内的 PNG、JPEG 或 WebP 图片'
    return
  }
  photo.value = file
}
function clearPicture() {
  if (fileInput.value) fileInput.value.value = ''
  photo.value = undefined
  draft.value.photo = undefined
  error.value = ''
}
async function submit() {
  const item = { ...draft.value, title: draft.value.title.trim() }
  if (!item.title || !preview.value || busy.value || (item.lunar && !lunar.value)) return
  busy.value = true
  error.value = ''
  try {
    if (photo.value) {
      const file = photo.value
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      const key = 'itab-cutdown-photo:' + createUniqueId('photo')
      await setWidgetIndexedDbValue(key, data)
      item.photo = key
    }
    if (props.item) {
      props.engine.updateItem(item.id, item)
      props.engine.setActiveItem(item.id)
    } else props.engine.addItem(item)
    emit('finish')
  } catch {
    error.value = '背景保存失败，请检查存储空间并重试'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <form class="organizer event-form" @submit.prevent="submit">
    <div class="fields">
      <label
        >名称<input required maxlength="48" v-model="draft.title" placeholder="例如：我的生日"
      /></label>
      <label
        >使用模板<select @change="applyPreset">
          <option>选择模板</option>
          <option v-for="preset in PRESET_TEMPLATES" :key="preset.title">{{ preset.title }}</option>
        </select></label
      >
      <label
        >事件类型<select v-model="draft.category" @change="categoryChanged(draft.category)">
          <option v-for="(name, id) in categoryNames" :key="id" :value="id">{{ name }}</option>
        </select></label
      >
      <label
        >原始公历日期<input
          type="date"
          required
          min="1901-01-01"
          max="2099-12-31"
          v-model="draft.targetDate"
      /></label>
      <label
        >计数方式<select v-model="draft.countMode" @change="draft.lunar = false">
          <option v-for="(name, id) in modes" :key="id" :value="id">{{ name }}</option>
        </select></label
      >
      <label
        >重复<select
          v-model="draft.repeat"
          :disabled="draft.countMode === 'countup'"
          @change="draft.lunar = false"
        >
          <option v-for="(name, id) in repeats" :key="id" :value="id">{{ name }}</option>
        </select></label
      >
      <label class="check"><input type="checkbox" v-model="draft.includeToday" />计入当天</label>
      <label v-if="draft.repeat === 'yearly' && draft.countMode !== 'countup'" class="check"
        ><input type="checkbox" v-model="draft.lunar" />按农历每年重复
        {{ lunar ? `${lunar.monthCn}${lunar.dayCn}` : '' }}</label
      >
      <label
        >自定义图标<input placeholder="符号或 Emoji" maxlength="6" v-model="draft.icon"
      /></label>
      <label
        >插画<select v-model="draft.illustration">
          <optgroup
            v-for="group in illustrationOptions"
            :key="group.category"
            :label="categoryNames[group.category]"
          >
            <option v-for="choice in group.items" :key="choice.id" :value="choice.id">
              {{ choice.label }}
            </option>
          </optgroup>
        </select></label
      >
      <label class="full"
        >备注<input v-model="draft.notes" maxlength="160" placeholder="写一句提醒"
      /></label>
      <div class="full palette">
        <button
          v-for="theme in themeOptions"
          :key="theme.id"
          :style="{ background: theme.bg }"
          :aria-pressed="draft.theme === theme.id && !draft.color"
          :aria-label="theme.label"
          :title="theme.label"
          type="button"
          @click="Object.assign(draft, { theme: theme.id, color: undefined })"
        ></button
        ><label class="check"
          >自选颜色<input
            type="color"
            :value="draft.color || '#2563eb'"
            @input="draft.color = ($event.target as HTMLInputElement).value"
        /></label>
      </div>
      <label class="full"
        >本地背景图<input
          ref="fileInput"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          @change="upload"
      /></label>
      <button type="button" v-if="draft.photo || photo || error" @click="clearPicture">
        移除背景
      </button>
    </div>
    <aside>
      <CutdownIllustration :type="draft.illustration" :size="84" :animated="false" /><strong
        >{{ draft.icon }} {{ draft.title || '事件预览' }}</strong
      >
      <template v-if="preview"
        ><b>{{ preview.prefix }} {{ preview.diffDays }} 天</b
        ><span>{{ preview.formattedTargetDate }}</span></template
      ><span v-else>请检查日期</span>
      <small v-if="draft.countMode === 'countup'">正计时从原始日期累计。</small
      ><small v-else-if="draft.lunar">没有对应闰月时使用普通月，缺少三十时取二十九。</small
      ><small v-else>重复日期超出当月天数时，按月末计算。</small>
      <p role="alert" v-if="error">{{ error }}</p>
      <button class="primary" :disabled="!preview || !draft.title.trim() || busy || !!error">
        {{ busy ? '保存中…' : '保存事件' }}</button
      ><button type="button" :disabled="busy" @click="emit('cancel')">取消</button>
    </aside>
  </form>
</template>
<style scoped src="../../organizer.css"></style>
<style scoped>
.event-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 225px;
  gap: 18px;
  align-items: start;
}
.fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}
.fields label {
  display: grid;
  gap: 3px;
  min-width: 0;
  font-size: 13px;
}
.fields .check,
.palette {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.full {
  grid-column: 1/-1;
}
.fields :is(input, select) {
  min-width: 0;
}
.palette button {
  padding: 0;
  border-radius: 50%;
  width: 24px;
  height: 24px;
}
.palette button[aria-pressed='true'] {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.palette input[type='color'] {
  padding: 0;
  width: 34px;
}
aside {
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: 20px;
  background: var(--app-surface-soft);
  border-radius: 18px;
  text-align: center;
  overflow-wrap: anywhere;
}
aside button {
  width: 100%;
}
aside b {
  font-size: 22px;
}
aside small {
  color: var(--app-text-secondary);
}
@media (max-width: 720px) {
  .event-form {
    grid-template-columns: 1fr;
  }
  .fields {
    gap: 10px;
  }
  aside {
    padding: 12px;
  }
  aside :deep(.cutdown-illustration-container) {
    display: none;
  }
}
</style>
