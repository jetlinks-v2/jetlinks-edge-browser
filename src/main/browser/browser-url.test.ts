import { describe, expect, it } from 'vitest'
import { buildGatewayUserAgent, hasSameOrigin, isHttpUrl, normalizeBrowserUrl } from './browser-url'

describe('gateway browser URL handling', () => {
  it('accepts gateway host and port input without an explicit scheme', () => {
    expect(normalizeBrowserUrl('192.168.1.20:8600')).toBe('http://192.168.1.20:8600/')
    expect(normalizeBrowserUrl('edge-gateway:8600')).toBe('http://edge-gateway:8600/')
  })

  it('allows only HTTP navigation', () => {
    expect(normalizeBrowserUrl('https://edge-gateway.local')).toBe('https://edge-gateway.local/')
    expect(() => normalizeBrowserUrl('file:///C:/Windows/System32')).toThrow('Unsupported browser protocol')
    expect(isHttpUrl('javascript:alert(1)')).toBe(false)
  })

  it('keeps navigation within the same gateway origin', () => {
    expect(hasSameOrigin('http://192.168.1.20:8600/', 'http://192.168.1.20:8600/#/device')).toBe(true)
    expect(hasSameOrigin('http://192.168.1.20:8600/', 'https://192.168.1.20:8600/')).toBe(false)
    expect(hasSameOrigin('http://192.168.1.20:8600/', 'http://192.168.1.20:8700/')).toBe(false)
    expect(hasSameOrigin('http://192.168.1.20:8600/', 'http://192.168.1.21:8600/')).toBe(false)
  })

  it('uses a Chrome-compatible user agent without Electron or Edge product tokens', () => {
    const userAgent = buildGatewayUserAgent('150.0.7871.129').toLowerCase()
    expect(userAgent.match(/chrome\/([\d.]+)/)?.[1]).toBe('150.0.7871.129')
    expect(userAgent).not.toContain('electron')
    expect(userAgent).not.toContain('edge')
  })
})
