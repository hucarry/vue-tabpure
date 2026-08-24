import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import UserProfilePanel from '../components/itab/UserProfilePanel.vue'

describe('UserProfilePanel', () => {
  it('renders local profile state when logged out', () => {
    const wrapper = mount(UserProfilePanel, {
      props: {
        previewUser: null,
        previewBackupLastUpdatedAt: '',
      },
    })

    expect(wrapper.text()).toContain('本地用户')
    expect(wrapper.text()).toContain('未登录')
    expect(wrapper.text()).toContain('登录后可使用云同步')
  })

  it('uses Supabase user metadata when logged in', () => {
    const wrapper = mount(UserProfilePanel, {
      props: {
        previewUser: {
          id: 'user_a',
          email: 'alex@example.com',
          user_metadata: { full_name: 'Alex Chen' },
        } as any,
        previewBackupLastUpdatedAt: '2026-06-26 12:00:00',
      },
    })

    expect(wrapper.text()).toContain('Alex Chen')
    expect(wrapper.text()).toContain('alex@example.com')
    expect(wrapper.text()).toContain('Supabase 云同步可用')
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
})
