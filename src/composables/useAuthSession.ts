import { computed, getCurrentScope, onScopeDispose, ref } from 'vue'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  signInWithEmailAndPassword,
  signOut,
  signUpWithEmailAndPassword,
} from '../utils/backupSync'
import { getJsonStorage, setJsonStorage } from '../utils/storageAdapter'

export type WebAuthTab = 'qrcode' | 'phone' | 'password'
export type AuthMode = 'web' | 'local'
export type QrCodeStatus = 'pending' | 'scanned' | 'confirmed' | 'expired'

export interface LocalProfileSession {
  nickname: string
  loggedInAt: string
}

export interface WebAuthSession {
  provider: WebAuthTab
  account: string
  displayName: string
  loggedInAt: string
}

const localProfileStorageKey = 'itab-local-profile'
const webSessionStorageKey = 'itab-web-session'

const localProfile = ref<LocalProfileSession | null>(
  getJsonStorage<LocalProfileSession | null>(localProfileStorageKey, null),
)
const webSession = ref<WebAuthSession | null>(
  getJsonStorage<WebAuthSession | null>(webSessionStorageKey, null),
)

export function isValidPhoneNumber(phone: string) {
  return /^1[3-9]\d{9}$/.test(phone.trim())
}

export function resetAuthSessionForTest() {
  localProfile.value = null
  webSession.value = null
  setJsonStorage(localProfileStorageKey, null)
  setJsonStorage(webSessionStorageKey, null)
}

export function useAuthSession() {
  const authError = ref('')
  const authNotice = ref('')
  const isSubmitting = ref(false)

  // 网页扫码登录状态（预留后端二维码票据与轮询接口）
  const qrStatus = ref<QrCodeStatus>('pending')
  const qrTicket = ref(`itab-qr-${Date.now().toString(36)}`)

  // 网页手机登录状态
  const phoneNumber = ref('')
  const phoneCode = ref('')
  const phoneCountdown = ref(0)
  let countdownTimer: number | undefined

  // 网页密码登录状态
  const passwordAccount = ref('')
  const passwordValue = ref('')
  const isRegisterMode = ref(false)

  // 本地登录状态
  const localNickname = ref(localProfile.value?.nickname || '本地用户')

  function clearCountdown() {
    if (countdownTimer !== undefined) {
      window.clearInterval(countdownTimer)
      countdownTimer = undefined
    }
  }

  if (getCurrentScope()) {
    onScopeDispose(() => {
      clearCountdown()
    })
  }

  const activeSession = computed(() => {
    if (webSession.value) {
      const name = webSession.value.displayName || webSession.value.account
      return {
        mode: 'web' as const,
        displayName: name,
        account: webSession.value.account,
        initials: name.trim().slice(0, 2).toUpperCase() || 'IT',
        badge: '网页账号',
      }
    }
    if (localProfile.value) {
      const name = localProfile.value.nickname
      return {
        mode: 'local' as const,
        displayName: name,
        account: '',
        initials: name.trim().slice(0, 2).toUpperCase() || '本地',
        badge: '本地登录',
      }
    }
    return {
      mode: 'guest' as const,
      displayName: '未登录',
      account: '',
      initials: '',
      badge: '访客',
    }
  })

  function clearFeedback() {
    authError.value = ''
    authNotice.value = ''
  }

  function saveWebSession(session: WebAuthSession) {
    webSession.value = session
    setJsonStorage(webSessionStorageKey, session)
  }

  function loginLocal(nickname?: string) {
    clearFeedback()
    const cleanName = (nickname ?? localNickname.value).trim()
    if (!cleanName) {
      authError.value = '请输入本地用户昵称'
      return false
    }
    const profile: LocalProfileSession = {
      nickname: cleanName,
      loggedInAt: new Date().toISOString(),
    }
    localProfile.value = profile
    setJsonStorage(localProfileStorageKey, profile)
    authNotice.value = `已本地登录：${cleanName}`
    return true
  }

  function refreshQrCode() {
    clearFeedback()
    qrStatus.value = 'pending'
    qrTicket.value = `itab-qr-${Date.now().toString(36)}`
  }

  // 预留网页扫码确认逻辑（后续对接真实扫码轮询接口时替换此处回调）
  async function confirmQrLogin(accountName = '微信用户') {
    clearFeedback()
    qrStatus.value = 'scanned'
    isSubmitting.value = true
    try {
      qrStatus.value = 'confirmed'
      saveWebSession({
        provider: 'qrcode',
        account: qrTicket.value,
        displayName: accountName,
        loggedInAt: new Date().toISOString(),
      })
      authNotice.value = '微信扫码登录成功'
      return true
    } finally {
      isSubmitting.value = false
    }
  }

  async function sendPhoneVerificationCode() {
    clearFeedback()
    if (!isValidPhoneNumber(phoneNumber.value)) {
      authError.value = '请输入正确的 11 位手机号码'
      return false
    }
    if (phoneCountdown.value > 0) {
      return false
    }

    // 预留短信验证码接口调用点
    phoneCountdown.value = 60
    clearCountdown()
    countdownTimer = window.setInterval(() => {
      if (phoneCountdown.value <= 1) {
        phoneCountdown.value = 0
        clearCountdown()
      } else {
        phoneCountdown.value -= 1
      }
    }, 1000)
    authNotice.value = '验证码已发送（演示环境任意 4~6 位数字即可）'
    return true
  }

  async function loginWithPhone() {
    clearFeedback()
    const cleanPhone = phoneNumber.value.trim()
    const cleanCode = phoneCode.value.trim()
    if (!isValidPhoneNumber(cleanPhone)) {
      authError.value = '请输入正确的 11 位手机号码'
      return false
    }
    if (!/^\d{4,6}$/.test(cleanCode)) {
      authError.value = '请输入 4~6 位数字验证码'
      return false
    }

    isSubmitting.value = true
    try {
      const masked = `${cleanPhone.slice(0, 3)}****${cleanPhone.slice(7)}`
      saveWebSession({
        provider: 'phone',
        account: cleanPhone,
        displayName: masked,
        loggedInAt: new Date().toISOString(),
      })
      authNotice.value = '手机验证码登录成功'
      return true
    } finally {
      isSubmitting.value = false
    }
  }

  async function loginWithPassword() {
    clearFeedback()
    const account = passwordAccount.value.trim()
    const password = passwordValue.value
    if (!account) {
      authError.value = '请输入账号或邮箱'
      return false
    }
    if (password.length < 6) {
      authError.value = '密码长度不能少于 6 位'
      return false
    }

    isSubmitting.value = true
    try {
      if (isSupabaseConfigured && account.includes('@')) {
        const user = isRegisterMode.value
          ? await signUpWithEmailAndPassword(account, password)
          : await signInWithEmailAndPassword(account, password)
        saveWebSession({
          provider: 'password',
          account,
          displayName: user?.email?.split('@')[0] || account.split('@')[0] || account,
          loggedInAt: new Date().toISOString(),
        })
        authNotice.value = isRegisterMode.value ? '注册并登录成功' : '网页账号登录成功'
        return true
      }

      // 未配置 Supabase 时的网页登录逻辑兜底（预留标准接口契约）
      saveWebSession({
        provider: 'password',
        account,
        displayName: account.includes('@') ? account.split('@')[0] || account : account,
        loggedInAt: new Date().toISOString(),
      })
      authNotice.value = isRegisterMode.value ? '账号注册并登录成功' : '网页密码登录成功'
      return true
    } catch (error) {
      authError.value = error instanceof Error ? error.message : '登录失败，请稍后重试'
      return false
    } finally {
      isSubmitting.value = false
    }
  }

  async function logout() {
    clearFeedback()
    if (webSession.value && isSupabaseConfigured) {
      try {
        await signOut()
      } catch {
        // 离线或会话已失效时继续清理本地会话态
      }
    }
    webSession.value = null
    localProfile.value = null
    setJsonStorage(webSessionStorageKey, null)
    setJsonStorage(localProfileStorageKey, null)
    authNotice.value = '已退出当前登录'
  }

  return {
    activeSession,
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
  }
}
