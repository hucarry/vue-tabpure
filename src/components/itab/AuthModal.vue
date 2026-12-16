<script setup lang="ts">
import { ref } from 'vue'
import WidgetDialog from './WidgetDialog.vue'
import {
  authDemoEnabled,
  useAuthSession,
  type AuthMode,
  type WebAuthTab,
} from '../../composables/useAuthSession'

defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
}>()

const authMode = ref<AuthMode>(authDemoEnabled ? 'web' : 'local')
const webTab = ref<WebAuthTab>('qrcode')

const {
  activeSession,
  hasLegacyDemoSession,
  authError,
  authNotice,
  isSubmitting,
  qrStatus,
  qrTicket,
  phoneNumber,
  phoneCode,
  phoneCountdown,
  passwordAccount,
  passwordValue,
  isRegisterMode,
  localNickname,
  clearFeedback,
  loginLocal,
  refreshQrCode,
  confirmQrLogin,
  sendPhoneVerificationCode,
  loginWithPhone,
  loginWithPassword,
  logout,
} = useAuthSession()

function switchMode(mode: AuthMode) {
  if (mode === 'web' && !authDemoEnabled) return
  authMode.value = mode
  clearFeedback()
}

function switchWebTab(tab: WebAuthTab) {
  webTab.value = tab
  clearFeedback()
}

async function handlePhoneSubmit() {
  const ok = await loginWithPhone()
  if (ok) {
    emit('update:show', false)
  }
}

async function handlePasswordSubmit() {
  const ok = await loginWithPassword()
  if (ok) {
    emit('update:show', false)
  }
}

async function handleQrDemoConfirm() {
  const ok = await confirmQrLogin()
  if (ok) {
    emit('update:show', false)
  }
}

function handleLocalSubmit() {
  const ok = loginLocal()
  if (ok) {
    emit('update:show', false)
  }
}
</script>

<template>
  <WidgetDialog
    :model-value="show"
    size="sm"
    :show-header="false"
    aria-label="TabPure 本地资料"
    panel-class="auth-dialog-panel"
    @update:model-value="emit('update:show', $event)"
  >
    <div class="auth-card">
      <button
        class="auth-close-btn"
        type="button"
        aria-label="关闭登录弹窗"
        data-dialog-initial-focus
        @click="emit('update:show', false)"
      >
        <span class="material-symbols-outlined">close</span>
      </button>

      <h2 class="auth-title">TabPure 本地资料</h2>

      <!-- 当前已登录状态条 -->
      <div v-if="activeSession.mode !== 'guest'" class="session-banner">
        <div class="session-info">
          <span class="session-avatar">{{ activeSession.initials }}</span>
          <div class="session-meta">
            <strong>{{ activeSession.displayName }}</strong>
            <span>{{ activeSession.badge }}</span>
          </div>
        </div>
        <button class="session-logout-btn" type="button" @click="logout">清除当前身份</button>
      </div>

      <!-- 顶层模式切换：网页登录 vs 本地登录 -->
      <div v-if="authDemoEnabled" class="mode-switch">
        <button
          type="button"
          class="mode-btn"
          :class="{ active: authMode === 'web' }"
          @click="switchMode('web')"
        >
          网页登录演示
        </button>
        <button
          type="button"
          class="mode-btn"
          :class="{ active: authMode === 'local' }"
          @click="switchMode('local')"
        >
          本地资料
        </button>
      </div>

      <!-- 网页登录 -->
      <div class="auth-stage">
        <template v-if="authDemoEnabled && authMode === 'web'">
          <p class="local-desc">开发演示，不发送短信，不连接微信或账号服务。请勿输入真实密码。</p>
          <div class="web-tabs" role="tablist">
            <button
              type="button"
              class="web-tab-btn"
              :class="{ active: webTab === 'qrcode' }"
              @click="switchWebTab('qrcode')"
            >
              <span class="material-symbols-outlined">qr_code_2</span>
              <span>扫码登录</span>
            </button>
            <button
              type="button"
              class="web-tab-btn"
              :class="{ active: webTab === 'phone' }"
              @click="switchWebTab('phone')"
            >
              <span class="material-symbols-outlined">smartphone</span>
              <span>手机登录</span>
            </button>
            <button
              type="button"
              class="web-tab-btn"
              :class="{ active: webTab === 'password' }"
              @click="switchWebTab('password')"
            >
              <span class="material-symbols-outlined">lock</span>
              <span>密码登录</span>
            </button>
          </div>

          <!-- 扫码登录 -->
          <div v-if="webTab === 'qrcode'" class="qr-panel">
            <div class="wechat-row">
              <span class="wechat-dot"></span>
              <span>微信登录</span>
            </div>

            <div class="qr-box" :title="`票据: ${qrTicket}`" @click="refreshQrCode">
              <svg viewBox="0 0 120 120" class="qr-svg" aria-label="微信登录二维码">
                <rect width="120" height="120" fill="#ffffff" />
                <!-- 左上角定位点 -->
                <rect
                  x="10"
                  y="10"
                  width="28"
                  height="28"
                  fill="none"
                  stroke="#111827"
                  stroke-width="5"
                />
                <rect x="18" y="18" width="12" height="12" fill="#111827" />
                <!-- 右上角定位点 -->
                <rect
                  x="82"
                  y="10"
                  width="28"
                  height="28"
                  fill="none"
                  stroke="#111827"
                  stroke-width="5"
                />
                <rect x="90" y="18" width="12" height="12" fill="#111827" />
                <!-- 左下角定位点 -->
                <rect
                  x="10"
                  y="82"
                  width="28"
                  height="28"
                  fill="none"
                  stroke="#111827"
                  stroke-width="5"
                />
                <rect x="18" y="90" width="12" height="12" fill="#111827" />
                <!-- 模拟数据点阵 -->
                <path
                  d="M46 12h6v6h-6zM58 12h12v6H58zM46 24h12v6H46zM64 24h6v12h-6zM12 46h12v6H12zM30 46h18v6H30zM54 46h12v12H54zM72 46h12v6H72zM92 46h16v6H92zM12 58h6v12h-6zM24 58h12v6H24zM42 64h12v12H42zM66 64h18v6H66zM92 58h6v18h-6zM102 64h6v12h-6zM48 84h12v6H48zM66 84h12v12H66zM84 84h12v6H84zM102 84h6v12h-6zM48 96h12v12H48zM66 102h18v6H66zM90 96h18v12H90z"
                  fill="#111827"
                />
              </svg>
            </div>

            <p class="qr-hint">
              打开微信 <strong>扫一扫</strong><br />
              <span>{{
                qrStatus === 'confirmed' ? '已确认登录' : '点击二维码刷新 · 关注后即可登录/注册'
              }}</span>
            </p>

            <button
              class="qr-demo-btn"
              type="button"
              :disabled="isSubmitting"
              @click="handleQrDemoConfirm"
            >
              {{ isSubmitting ? '登录中...' : '模拟扫码确认登录' }}
            </button>
          </div>

          <!-- 手机登录 -->
          <form
            v-else-if="webTab === 'phone'"
            class="auth-form"
            @submit.prevent="handlePhoneSubmit"
          >
            <input
              v-model="phoneNumber"
              type="tel"
              maxlength="11"
              class="auth-input"
              placeholder="请输入 11 位手机号"
            />
            <div class="code-row">
              <input
                v-model="phoneCode"
                type="text"
                maxlength="6"
                class="auth-input"
                placeholder="输入验证码"
              />
              <button
                class="code-btn"
                type="button"
                :disabled="phoneCountdown > 0"
                @click="sendPhoneVerificationCode"
              >
                {{ phoneCountdown > 0 ? `${phoneCountdown}s` : '获取验证码' }}
              </button>
            </div>
            <button class="auth-submit-btn" type="submit" :disabled="isSubmitting">
              {{ isSubmitting ? '登录中...' : '登录 / 注册' }}
            </button>
          </form>

          <!-- 密码登录 -->
          <form v-else class="auth-form" @submit.prevent="handlePasswordSubmit">
            <input
              v-model="passwordAccount"
              type="text"
              class="auth-input"
              placeholder="请输入账号或邮箱"
            />
            <input
              v-model="passwordValue"
              type="password"
              class="auth-input"
              placeholder="请输入密码（不少于 6 位）"
            />
            <div class="password-extra">
              <button type="button" class="link-btn" @click="isRegisterMode = !isRegisterMode">
                {{ isRegisterMode ? '已有账号？去登录' : '没有账号？注册新账号' }}
              </button>
            </div>
            <button class="auth-submit-btn" type="submit" :disabled="isSubmitting">
              {{ isSubmitting ? '处理中...' : isRegisterMode ? '注册并登录' : '立即登录' }}
            </button>
          </form>
        </template>

        <!-- 本地登录 -->
        <form v-else class="auth-form auth-form-centered" @submit.prevent="handleLocalSubmit">
          <p class="local-desc">
            昵称仅保存在当前浏览器，无需注册。可在「设置 → 备份与恢复」导出备份。
          </p>
          <input
            v-model="localNickname"
            type="text"
            maxlength="16"
            class="auth-input"
            placeholder="请输入本地昵称（如：常用工作台）"
          />
          <button class="auth-submit-btn" type="submit">进入本地工作台</button>
        </form>
      </div>

      <p v-if="authError" class="auth-feedback error">{{ authError }}</p>
      <p v-else-if="authNotice" class="auth-feedback success">{{ authNotice }}</p>
      <p v-else-if="hasLegacyDemoSession" class="auth-feedback">
        旧版网页登录记录来自演示，当前使用本地资料。桌面和小组件数据已保留。
      </p>

      <p class="auth-agreement">本地资料无需账号。隐私说明可在「设置 → 关于」查看。</p>
    </div>
  </WidgetDialog>
</template>

<style scoped>
:global(.auth-dialog-panel) {
  background: #ffffff;
  color: #1f2937;
  border: 0;
  border-radius: 22px;
}

.auth-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 28px 28px 22px;
  gap: 14px;
  background: #ffffff;
  color: #1f2937;
}

.auth-close-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 0;
  background: transparent;
  color: #94a3b8;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.auth-close-btn:hover {
  background: #f1f5f9;
  color: #334155;
}

.auth-title {
  margin: 4px 0 2px;
  font-size: 20px;
  font-weight: 700;
  color: #4b5563;
}

.session-banner {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}
.session-info {
  display: flex;
  align-items: center;
  gap: 10px;
}
.session-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #111827;
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}
.session-meta {
  display: flex;
  flex-direction: column;
  font-size: 12px;
}
.session-meta span {
  color: #64748b;
  font-size: 11px;
}
.session-logout-btn {
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #475569;
  border-radius: 8px;
  padding: 4px 10px;
  font-size: 12px;
  cursor: pointer;
}

.mode-switch {
  display: flex;
  gap: 8px;
  background: #f1f5f9;
  padding: 3px;
  border-radius: 999px;
}
.mode-btn {
  border: 0;
  background: transparent;
  color: #64748b;
  font-size: 12px;
  font-weight: 600;
  padding: 5px 14px;
  border-radius: 999px;
  cursor: pointer;
}
.mode-btn.active {
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.auth-stage {
  width: 100%;
  height: 318px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.web-tabs {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  background: #e8eaed;
  border-radius: 999px;
  padding: 4px;
}

.web-tab-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: 0;
  background: transparent;
  color: #4b5563;
  font-size: 13px;
  font-weight: 500;
  padding: 7px 6px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.2s;
}
.web-tab-btn .material-symbols-outlined {
  font-size: 16px;
}
.web-tab-btn.active {
  background: #0f1115;
  color: #ffffff;
}

.qr-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 4px 0;
}
.wechat-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #4b5563;
}
.wechat-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #07c160;
}

.qr-box {
  width: 156px;
  height: 156px;
  padding: 10px;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  background: #ffffff;
  cursor: pointer;
}
.qr-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.qr-hint {
  margin: 0;
  text-align: center;
  font-size: 12px;
  line-height: 1.6;
  color: #6b7280;
}
.qr-hint strong {
  color: #111827;
}

.qr-demo-btn {
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #334155;
  border-radius: 999px;
  padding: 6px 14px;
  font-size: 12px;
  cursor: pointer;
}
.qr-demo-btn:hover {
  background: #eff6ff;
  border-color: #93c5fd;
  color: #1d4ed8;
}

.auth-form {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 6px 0;
  margin: auto 0;
}

.auth-form-centered {
  padding: 12px 0;
}

.local-desc {
  margin: 0;
  font-size: 12px;
  color: #64748b;
  text-align: center;
}

.auth-input {
  width: 100%;
  height: 40px;
  padding: 0 14px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #f8fafc;
  color: #111827;
  font-size: 13px;
  outline: none;
  box-sizing: border-box;
}
.auth-input:focus {
  border-color: #2563eb;
  background: #ffffff;
}

.code-row {
  display: flex;
  gap: 8px;
}
.code-btn {
  flex-shrink: 0;
  padding: 0 12px;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #ffffff;
  color: #334155;
  font-size: 12px;
  cursor: pointer;
}
.code-btn:disabled {
  color: #94a3b8;
  cursor: not-allowed;
}

.password-extra {
  display: flex;
  justify-content: flex-end;
}
.link-btn {
  border: 0;
  background: transparent;
  color: #2563eb;
  font-size: 12px;
  cursor: pointer;
  padding: 0;
}

.auth-submit-btn {
  width: 100%;
  height: 40px;
  border: 0;
  border-radius: 999px;
  background: #0f1115;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.auth-submit-btn:hover {
  background: #1f2937;
}

.auth-feedback {
  margin: 0;
  font-size: 12px;
  text-align: center;
}
.auth-feedback.error {
  color: #dc2626;
}
.auth-feedback.success {
  color: #16a34a;
}

.auth-agreement {
  margin: 4px 0 0;
  font-size: 11px;
  color: #9ca3af;
  text-align: center;
}
.link-text {
  color: #3b82f6;
}
</style>
