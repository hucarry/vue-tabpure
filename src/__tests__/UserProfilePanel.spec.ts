import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UserProfilePanel from '../components/itab/UserProfilePanel.vue'
import { resetAuthSessionForTest, useAuthSession } from '../composables/useAuthSession'

describe('UserProfilePanel', () => {
  beforeEach(() => {
    localStorage.clear()
    resetAuthSessionForTest()
  })

  it('shows the saved local profile when no preview override is supplied', () => {
    useAuthSession().loginLocal('我的工作台')
    const wrapper = mount(UserProfilePanel)
    expect(wrapper.text()).toContain('我的工作台')
    expect(wrapper.text()).toContain('本地资料')
    expect(wrapper.text()).not.toContain('未登录')
    wrapper.unmount()
  })

  it('renders local profile state when logged out', () => {
    const wrapper = mount(UserProfilePanel, {
      props: {
        previewUser: null,
        previewBackupLastUpdatedAt: '',
      },
    })

    expect(wrapper.text()).toContain('本地用户')
    expect(wrapper.text()).toContain('未登录')
    expect(wrapper.text()).toContain('可在备份页配置 WebDAV 手动备份')
  })

  it('uses active web account preview metadata when logged in', () => {
    const wrapper = mount(UserProfilePanel, {
      props: {
        previewUser: {
          mode: 'web',
          displayName: 'Alex Chen',
          account: 'alex@example.com',
        },
        previewBackupLastUpdatedAt: '2026-06-26 12:00:00',
      },
    })

    expect(wrapper.text()).toContain('Alex Chen')
    expect(wrapper.text()).toContain('alex@example.com')
    expect(wrapper.text()).toContain('开发演示（未认证）')
  })

  it('emits backup navigation and local backup actions', async () => {
    const wrapper = mount(UserProfilePanel, {
      props: {
        previewUser: null,
        previewBackupLastUpdatedAt: '',
      },
    })

    await wrapper
      .findAll('button')
      .find((button) => button.text().includes('打开备份'))
      ?.trigger('click')
    expect(wrapper.emitted('openBackup')).toHaveLength(1)
  })

  it('routes backup and WebDAV shortcuts through the backup panel before acting', async () => {
    const wrapper = mount(UserProfilePanel, {
      props: { previewUser: null, previewBackupLastUpdatedAt: '' },
    })

    for (const name of [
      '前往 WebDAV 备份',
      '前往 WebDAV 恢复',
      '前往导出本地数据',
      '前往导入备份数据',
    ]) {
      const button = wrapper.findAll('button').find((item) => item.text().trim() === name)
      expect(button).toBeDefined()
      await button!.trigger('click')
    }

    expect(wrapper.emitted('openBackup')).toHaveLength(4)
    expect(wrapper.find('input[type="file"]').exists()).toBe(false)
  })
})
