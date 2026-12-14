// Classic local script runs before the first paint under Manifest V3.
try {
  const settings = JSON.parse(localStorage.getItem('itab-settings') || '{}')
  const dark =
    settings.followSystem === false
      ? settings.darkMode
      : matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
} catch {
  /* System colors remain available without storage. */
}
