<script setup lang="ts">
defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
}>()

function close() {
  emit('update:show', false)
}
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="sidebar-editor-backdrop" @click.self="close">
      <section class="donation-panel">
        <header class="sidebar-editor-header">
          <div>
            <h2>请作者喝杯咖啡</h2>
            <p>感谢你的支持，可以使用支付宝或微信打赏。</p>
          </div>
          <button class="sidebar-editor-close" aria-label="关闭" type="button" @click="close">
            <span class="material-symbols-outlined">close</span>
          </button>
        </header>

        <div class="donation-methods">
          <article class="donation-card donation-card-alipay">
            <div class="donation-qr" aria-label="支付宝收款码占位">
              <span class="material-symbols-outlined">qr_code_2</span>
            </div>
            <h3>支付宝</h3>
            <p>扫码打赏</p>
          </article>

          <article class="donation-card donation-card-wechat">
            <div class="donation-qr" aria-label="微信收款码占位">
              <span class="material-symbols-outlined">qr_code_2</span>
            </div>
            <h3>微信</h3>
            <p>扫码打赏</p>
          </article>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.sidebar-editor-backdrop {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: grid;
  place-items: center;
  background: rgba(4, 10, 18, 0.45);
  backdrop-filter: blur(8px);
}

.donation-panel {
  display: flex;
  width: min(420px, calc(100vw - 32px));
  flex-direction: column;
  gap: 20px;
  padding: 24px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 20px;
  background: rgba(18, 27, 40, 0.94);
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.5);
  color: #fff;
}

.sidebar-editor-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.sidebar-editor-header h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
}

.sidebar-editor-header p {
  margin: 4px 0 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.65);
}

.sidebar-editor-close {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: rgba(255, 255, 255, 0.65);
  cursor: pointer;
}

.sidebar-editor-close:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.donation-methods {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.donation-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
}

.donation-qr {
  display: grid;
  width: 110px;
  height: 110px;
  place-items: center;
  border: 1px dashed rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
}

.donation-qr span {
  font-size: 54px;
  opacity: 0.6;
}

.donation-card h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.donation-card p {
  margin: 0;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.55);
}

.donation-card-alipay h3 {
  color: #1677ff;
}

.donation-card-wechat h3 {
  color: #07c160;
}
</style>
