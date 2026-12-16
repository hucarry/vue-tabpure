import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

async function loadAuth(demo = false, development = true) {
  vi.stubEnv('DEV', development)
  vi.stubEnv('PROD', !development)
  vi.stubEnv('VITE_ENABLE_AUTH_DEMO', demo ? 'true' : 'false')
  return import('../composables/useAuthSession')
}

describe('useAuthSession & AuthModal', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.resetModules()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    vi.unstubAllEnvs()
    document.body.innerHTML = ''
  })

  it('supports local profiles without opting into demo authentication', async () => {
    const { useAuthSession } = await loadAuth()
    const auth = useAuthSession()
    expect(auth.activeSession.value.mode).toBe('guest')
    expect(auth.authDemoEnabled).toBe(false)
    expect(auth.loginLocal('  ')).toBe(false)
    expect(auth.authError.value).toContain('昵称')
    expect(auth.loginLocal('摸鱼工作台')).toBe(true)
    expect(auth.activeSession.value).toMatchObject({ mode: 'local', displayName: '摸鱼工作台' })
    await auth.logout()
    expect(auth.activeSession.value.mode).toBe('guest')
  })

  it.each([false, true])(
    'blocks all web session creation in production (flag: %s)',
    async (flag) => {
      const { useAuthSession, authDemoEnabled } = await loadAuth(flag, false)
      const auth = useAuthSession()
      auth.phoneNumber.value = '13800138000'
      auth.phoneCode.value = '123456'
      auth.passwordAccount.value = 'alice@example.com'
      auth.passwordValue.value = 'secret123'
      expect(authDemoEnabled).toBe(false)
      expect(await auth.confirmQrLogin()).toBe(false)
      expect(await auth.sendPhoneVerificationCode()).toBe(false)
      expect(await auth.loginWithPhone()).toBe(false)
      expect(await auth.loginWithPassword()).toBe(false)
      expect(auth.authError.value).toContain('尚未接入')
      expect(auth.activeSession.value.mode).toBe('guest')
      expect(auth.phoneCountdown.value).toBe(0)
      expect(auth.qrStatus.value).toBe('pending')
      expect(localStorage.getItem('itab-web-session')).toBeNull()
    },
  )

  it('does not treat a historical demo record as an authenticated identity', async () => {
    const legacy = JSON.stringify({
      provider: 'password',
      account: 'old@example.com',
      displayName: 'Old',
      loggedInAt: '2026-12-01',
    })
    const local = JSON.stringify({ nickname: 'Saved profile', loggedInAt: '2026-12-01' })
    localStorage.setItem('itab-web-session', legacy)
    localStorage.setItem('itab-local-profile', local)
    localStorage.setItem('itab-links-by-tab', '{"office":[]}')
    const { useAuthSession } = await loadAuth(true, false)
    const auth = useAuthSession()
    expect(auth.activeSession.value).toMatchObject({ mode: 'local', displayName: 'Saved profile' })
    expect(auth.hasLegacyDemoSession).toBe(true)
    expect(localStorage.getItem('itab-web-session')).toBe(legacy)
    expect(localStorage.getItem('itab-local-profile')).toBe(local)
    expect(localStorage.getItem('itab-links-by-tab')).toBe('{"office":[]}')
  })

  it('allows clearly marked demo flows only with explicit development opt-in', async () => {
    const { useAuthSession } = await loadAuth(true)
    const auth = useAuthSession()
    expect(auth.authDemoEnabled).toBe(true)
    const initialTicket = auth.qrTicket.value
    vi.advanceTimersByTime(50)
    auth.refreshQrCode()
    expect(auth.qrTicket.value).not.toBe(initialTicket)
    expect(await auth.confirmQrLogin('微信扫码测试')).toBe(true)
    expect(auth.activeSession.value).toMatchObject({ mode: 'web', badge: '开发演示（未认证）' })
    auth.phoneNumber.value = '13800138000'
    expect(await auth.sendPhoneVerificationCode()).toBe(true)
    vi.advanceTimersByTime(2000)
    expect(auth.phoneCountdown.value).toBe(58)
    auth.phoneCode.value = '123456'
    expect(await auth.loginWithPhone()).toBe(true)
    auth.passwordAccount.value = 'alice@example.com'
    auth.passwordValue.value = 'secret123'
    expect(await auth.loginWithPassword()).toBe(true)
    expect(auth.authNotice.value).toContain('未注册或认证')
  })

  it('renders only local profile fields in production even with the demo flag enabled', async () => {
    await loadAuth(true, false)
    const { default: AuthModal } = await import('../components/itab/AuthModal.vue')
    const wrapper = mount(AuthModal, { props: { show: true } })
    await flushPromises()
    expect(document.body.textContent).toContain('TabPure 本地资料')
    expect(document.body.textContent).toContain('无需注册')
    expect(document.body.textContent).not.toContain('扫码登录')
    expect(document.body.textContent).not.toContain('手机登录')
    expect(document.body.textContent).not.toContain('密码登录')
    expect(document.querySelector('input[type="password"]')).toBeNull()
    wrapper.unmount()
  })

  it('renders a visible development warning when demo UI is enabled', async () => {
    await loadAuth(true)
    const { default: AuthModal } = await import('../components/itab/AuthModal.vue')
    const wrapper = mount(AuthModal, { props: { show: true } })
    await flushPromises()
    expect(document.body.textContent).toContain('网页登录演示')
    expect(document.body.textContent).toContain('不发送短信')
    expect(document.body.textContent).toContain('请勿输入真实密码')
    wrapper.unmount()
  })
})
