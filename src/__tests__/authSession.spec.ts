import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

vi.mock('../utils/backupSync', () => ({
  signInWithEmailAndPassword: vi.fn(async (email: string) => ({
    id: 'mock-user-1',
    email,
  })),
  signUpWithEmailAndPassword: vi.fn(async (email: string) => ({
    id: 'mock-user-1',
    email,
  })),
  signOut: vi.fn(async () => undefined),
}))

import { resetAuthSessionForTest, useAuthSession } from '../composables/useAuthSession'
import AuthModal from '../components/itab/AuthModal.vue'

describe('useAuthSession & AuthModal', () => {
  beforeEach(() => {
    localStorage.clear()
    resetAuthSessionForTest()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('supports local login and logout', async () => {
    const auth = useAuthSession()
    expect(auth.activeSession.value.mode).toBe('guest')

    expect(auth.loginLocal('  ')).toBe(false)
    expect(auth.authError.value).toContain('昵称')

    expect(auth.loginLocal('摸鱼工作台')).toBe(true)
    expect(auth.activeSession.value.mode).toBe('local')
    expect(auth.activeSession.value.displayName).toBe('摸鱼工作台')

    await auth.logout()
    expect(auth.activeSession.value.mode).toBe('guest')
  })

  it('supports web qrcode, phone verification, and password login flows', async () => {
    const auth = useAuthSession()

    // 1. 网页扫码登录
    const initialTicket = auth.qrTicket.value
    vi.advanceTimersByTime(50)
    auth.refreshQrCode()
    expect(auth.qrTicket.value).not.toBe(initialTicket)
    await auth.confirmQrLogin('微信扫码测试')
    expect(auth.activeSession.value.mode).toBe('web')
    expect(auth.activeSession.value.displayName).toBe('微信扫码测试')

    // 2. 网页手机验证码登录
    auth.phoneNumber.value = '13800138000'
    expect(await auth.sendPhoneVerificationCode()).toBe(true)
    expect(auth.phoneCountdown.value).toBe(60)
    vi.advanceTimersByTime(2000)
    expect(auth.phoneCountdown.value).toBe(58)

    auth.phoneCode.value = '123456'
    expect(await auth.loginWithPhone()).toBe(true)
    expect(auth.activeSession.value.displayName).toBe('138****8000')

    // 3. 网页密码登录
    auth.passwordAccount.value = 'alice@example.com'
    auth.passwordValue.value = 'secret123'
    expect(await auth.loginWithPassword()).toBe(true)
    expect(auth.activeSession.value.displayName).toBe('alice')
  })

  it('renders AuthModal with web and local login tabs', async () => {
    const wrapper = mount(AuthModal, {
      props: {
        show: true,
      },
    })
    await flushPromises()

    expect(document.body.textContent).toContain('欢迎登录您的 iTab')
    expect(document.body.textContent).toContain('扫码登录')
    expect(document.body.textContent).toContain('手机登录')
    expect(document.body.textContent).toContain('密码登录')
    expect(document.body.textContent).toContain('本地登录')

    wrapper.unmount()
  })
})
