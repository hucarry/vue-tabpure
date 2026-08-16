export interface UserSettings {
  unit: 'MB/s' | 'Mbps'
  theme: 'blue' | 'cyberpunk' | 'green' | 'purple'
  bandwidthLevel: number // in Mbps, e.g., 100, 300, 500, 1000
  interval: number // in ms, e.g. 1000, 2000, 3000
  customNodeLabel: string
  customNodeUrl: string
}

export interface LatencyNode {
  id: string
  label: string
  url: string
  latency: number | null
  status: 'pending' | 'testing' | 'success' | 'error'
}

export interface DiagItem {
  key: string
  name: string
  status: 'checking' | 'success' | 'warning' | 'error'
  result: string
}

export const defaultSettings: UserSettings = {
  unit: 'MB/s',
  theme: 'blue',
  bandwidthLevel: 300,
  interval: 2000,
  customNodeLabel: '本地局域网',
  customNodeUrl: 'https://www.baidu.com/favicon.ico',
}
