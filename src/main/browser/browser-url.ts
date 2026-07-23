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

export function hasSameOrigin(firstUrl: string, secondUrl: string): boolean {
  try {
    return new URL(firstUrl).origin === new URL(secondUrl).origin
  } catch {
    return false
  }
}

export function buildGatewayUserAgent(chromeVersion: string): string {
  return [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    'AppleWebKit/537.36 (KHTML, like Gecko)',
    `Chrome/${chromeVersion}`,
    'Safari/537.36'
  ].join(' ')
}
