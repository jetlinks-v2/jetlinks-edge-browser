export function normalizeBrowserUrl(rawUrl: string): string {
  const value = rawUrl.trim()
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `http://${value}`
  const url = new URL(candidate)
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`Unsupported browser protocol: ${url.protocol}`)
  }
  return url.toString()
}

export function isHttpUrl(rawUrl: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(rawUrl).protocol)
  } catch {
    return false
  }
}
