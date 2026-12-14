<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useItabStore } from '../../stores/itab'
const emit = defineEmits<{ done: [] }>()
const store = useItabStore()
const modal = ref<HTMLDialogElement>()
const step = ref(0)
const pages = [
  {
    icon: 'palette',
    title: '欢迎使用 TabPure',
    text: '先选一个喜欢的外观。以后可以在「设置 → 主题/壁纸」随时更改。',
  },
  {
    icon: 'dashboard',
    title: '把常用网站放在手边',
    text: '点击「添加图标」放入网站或小组件。右键桌面选择「编辑主页」，就能框选图标、创建文件夹或移动到其他频道。',
  },
  {
    icon: 'inventory_2',
    title: '留一份自己的备份',
    text: '桌面和笔记保存在本机。换设备或卸载前，请在「设置 → 备份与恢复」导出文件。填写加密口令后再导出，可保护备份内容。',
  },
]
const current = computed(() => pages[step.value]!)
const theme = computed(() =>
  store.settings.followSystem ? '跟随系统' : store.settings.darkMode ? '深色' : '浅色',
)
function choose(value: string) {
  store.settings.followSystem = value === '跟随系统'
  if (!store.settings.followSystem) store.settings.darkMode = value === '深色'
}
function finish() {
  modal.value?.close()
  emit('done')
}
onMounted(() => modal.value?.showModal())
</script>
<template>
  <dialog
    ref="modal"
    class="welcome"
    aria-label="TabPure 使用引导"
    aria-modal="true"
    @cancel.prevent="finish"
    @keydown.stop
  >
    <header><strong>TabPure</strong><button type="button" @click="finish">跳过引导</button></header>
    <section aria-live="polite" aria-atomic="true">
      <div class="emblem" aria-hidden="true">
        <span class="material-symbols-outlined">{{ current.icon }}</span>
      </div>
      <small>第 {{ step + 1 }} 步，共 3 步</small>
      <h1>{{ current.title }}</h1>
      <p>{{ current.text }}</p>
    </section>
    <div v-if="step === 0" class="choices" role="group" aria-label="外观">
      <button
        v-for="option in ['跟随系统', '浅色', '深色']"
        :key="option"
        :aria-pressed="theme === option"
        @click="choose(option)"
      >
        {{ option }}
      </button>
    </div>
    <p v-else-if="step === 1" class="tip">
      按 <kbd>?</kbd> 看桌面快捷键。侧栏的「快速搜索」可以跨频道查找网站。
    </p>
    <p v-else class="tip">
      在线壁纸、网站图标和搜索会联系外部服务。详见「设置 → 关于 → 隐私说明」。
    </p>
    <footer>
      <button v-if="step" @click="step--">上一步</button
      ><button class="primary" autofocus @click="step === 2 ? finish() : step++">
        {{ step === 2 ? '进入桌面' : '下一步' }}
      </button>
    </footer>
  </dialog>
</template>
<style scoped>
.welcome {
  margin: auto;
  width: min(450px, calc(100vw - 28px));
  max-height: 92dvh;
  overflow: auto;
  padding: clamp(18px, 5vw, 32px);
  border: 1px solid var(--app-border);
  border-radius: 24px;
  color: var(--app-text-primary);
  background: var(--app-surface-strong);
  box-shadow: 0 24px 80px #08152642;
  font:
    14px/1.65 system-ui,
    sans-serif;
}
.welcome::backdrop {
  background: #0a182c80;
  backdrop-filter: blur(9px);
}
header,
footer,
.choices {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
strong {
  font-size: 18px;
  letter-spacing: -0.5px;
}
section {
  padding: 24px 0 18px;
}
.emblem {
  display: grid;
  place-items: center;
  width: 58px;
  height: 58px;
  border-radius: var(--panel-radius);
  background: linear-gradient(140deg, #2163de, #5040b0);
  color: white;
  margin-bottom: 18px;
}
.emblem span {
  font-size: 30px;
}
h1 {
  font-size: clamp(20px, 5vw, 26px);
  font-weight: 650;
  line-height: 1.35;
  margin: 5px 0 10px;
}
p,
small,
header button {
  color: var(--app-text-secondary);
}
button {
  cursor: pointer;
  min-height: 40px;
  padding: 6px 12px;
  border-radius: 11px;
}
.choices button {
  flex: 1;
  padding-inline: 4px;
  border: 1px solid var(--app-border);
}
.choices button[aria-pressed='true'] {
  border-color: var(--app-focus-ring);
  background: rgb(var(--theme-accent-rgb) / 0.14);
  font-weight: 650;
}
.tip {
  padding: 12px 14px;
  background: var(--app-surface-soft);
  border-radius: 12px;
  font-size: 13px;
}
footer {
  margin-top: 22px;
}
.primary {
  margin-left: auto;
  background: #2357c6;
  color: white;
  font-weight: 600;
  padding-inline: 24px;
}
button:hover {
  box-shadow: inset 0 0 0 2px var(--app-focus-ring);
}
</style>
