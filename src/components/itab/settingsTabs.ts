export type SettingsTab =
  | 'user'
  | 'subscribe'
  | 'openMethod'
  | 'searchBar'
  | 'icon'
  | 'dateTime'
  | 'themeWallpaper'
  | 'layout'
  | 'sidebar'
  | 'backup'
  | 'reset'
  | 'about'

export const settingsTabMetaMap: Record<SettingsTab, { title: string; subtitle: string }> = {
  user: { title: '账户', subtitle: '登录、同步和账号状态' },
  subscribe: { title: '订阅', subtitle: '升级权益与获取更新' },
  openMethod: { title: '打开方式', subtitle: '控制新标签与跳转行为' },
  searchBar: { title: '搜索栏', subtitle: '调整搜索框外观与交互' },
  icon: { title: '图标', subtitle: '配置图标样式、尺寸和间距' },
  dateTime: { title: '时间日期', subtitle: '管理时钟与农历显示' },
  themeWallpaper: { title: '主题与壁纸', subtitle: '切换背景、遮罩和明暗模式' },
  layout: { title: '布局', subtitle: '控制主页内容排列方式' },
  sidebar: { title: '侧栏', subtitle: '编辑导航和侧栏显示方式' },
  backup: { title: '备份', subtitle: '导入、导出和云端同步' },
  reset: { title: '重置', subtitle: '恢复默认设置或清理数据' },
  about: { title: '关于', subtitle: '查看版本与项目说明' },
}
