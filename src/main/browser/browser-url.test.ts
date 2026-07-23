import { describe, expect, it } from 'vitest'
import { isHttpUrl, normalizeBrowserUrl } from './browser-url'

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
})
