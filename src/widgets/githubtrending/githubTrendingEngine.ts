import { fetchWithRetry } from '../../utils/fetchWithRetry'

export interface TrendingRepo {
  id: number
  fullName: string
  description: string
  stars: number
  language: string
  url: string
}

export interface GithubTrendingCache {
  language: string
  repos: TrendingRepo[]
  updatedAt: number
  isLive: boolean
}

export const TRENDING_LANGUAGES = ['all', 'TypeScript', 'Python', 'Rust', 'Go'] as const

export const FALLBACK_REPOS: TrendingRepo[] = [
  {
    id: 1,
    fullName: 'vuejs/core',
    description: 'The progressive JavaScript framework for building modern web UI.',
    stars: 48200,
    language: 'TypeScript',
    url: 'https://github.com/vuejs/core',
  },
  {
    id: 2,
    fullName: 'vitejs/vite',
    description: 'Next generation frontend tooling. It is fast!',
    stars: 71500,
    language: 'TypeScript',
    url: 'https://github.com/vitejs/vite',
  },
  {
    id: 3,
    fullName: 'astral-sh/uv',
    description: 'An extremely fast Python package and project manager, written in Rust.',
    stars: 42300,
    language: 'Rust',
    url: 'https://github.com/astral-sh/uv',
  },
  {
    id: 4,
    fullName: 'ollama/ollama',
    description: 'Get up and running with Llama, Mistral, Gemma, and other large language models.',
    stars: 118000,
    language: 'Go',
    url: 'https://github.com/ollama/ollama',
  },
  {
    id: 5,
    fullName: 'deepseek-ai/DeepSeek-V3',
    description: 'Open-source frontier mixture-of-experts language model.',
    stars: 89000,
    language: 'Python',
    url: 'https://github.com/deepseek-ai/DeepSeek-V3',
  },
]

export function formatStarCount(stars: number): string {
  if (stars >= 1000) return `${(stars / 1000).toFixed(1)}k`
  return String(stars)
}

export async function fetchTrendingRepos(
  language: string,
  signal?: AbortSignal,
): Promise<TrendingRepo[]> {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const dateStr = weekAgo.toISOString().slice(0, 10)
  const langQuery =
    language && language !== 'all' ? `+language:${encodeURIComponent(language)}` : ''
  const url = `https://api.github.com/search/repositories?q=created:>${dateStr}${langQuery}&sort=stars&order=desc&per_page=8`

  const payload = await fetchWithRetry<{
    items?: Array<{
      id: number
      full_name: string
      description: string | null
      stargazers_count: number
      language: string | null
      html_url: string
    }>
  }>(url, { signal }, { timeout: 6000, retries: 1 })

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    throw new Error('Empty GitHub trending response')
  }

  return payload.items.map((item) => ({
    id: item.id,
    fullName: item.full_name,
    description: item.description || 'No description provided.',
    stars: item.stargazers_count,
    language: item.language || 'Unknown',
    url: item.html_url,
  }))
}
