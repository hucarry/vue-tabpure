export interface IpDetails {
  ip: string
  country: string
  countryCode: string
  region: string
  city: string
  isp: string
  asn: string
  status: 'loading' | 'success' | 'error'
  baiduLatency: number | null
  cfLatency: number | null
  githubLatency: number | null
}

export type LatencyLevel = 'good' | 'normal' | 'bad' | 'unknown'
