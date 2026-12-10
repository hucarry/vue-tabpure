export interface OnlineWallpaper {
  url: string
  author: string
  authorUrl: string
}

export const onlineWallpapers: readonly OnlineWallpaper[] = [
  {
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
  },
  {
    url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1920&q=80',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
  },
  {
    url: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=1920&q=80',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
  },
  {
    url: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1920&q=80',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
  },
  {
    url: 'https://images.unsplash.com/photo-1506748686214-e9df14d4d9d0?auto=format&fit=crop&w=1920&q=80',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
  },
  {
    url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1920&q=80',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
  },
  {
    url: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=80',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
  },
  {
    url: 'https://images.unsplash.com/photo-1475924156734-496f6cac6ec1?auto=format&fit=crop&w=1920&q=80',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
  },
  {
    url: 'https://images.unsplash.com/photo-1433832597046-4f10e10ac764?auto=format&fit=crop&w=1920&q=80',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
  },
  {
    url: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=1920&q=80',
    author: 'Unsplash',
    authorUrl: 'https://unsplash.com',
  },
] as const

export const defaultOnlineWallpaper = onlineWallpapers[0]!

export function pickOnlineWallpaper(currentUrl = '') {
  const available = onlineWallpapers.filter((wallpaper) => wallpaper.url !== currentUrl)
  return available[Math.floor(Math.random() * available.length)] ?? defaultOnlineWallpaper
}
