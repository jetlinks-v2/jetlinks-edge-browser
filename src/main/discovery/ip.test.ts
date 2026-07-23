import { describe, expect, it } from 'vitest'
import { enumerateHosts, ipToNumber, isPrivateIpv4, normalizeCidr, numberToIp, parseCidr } from './ip'

describe('IPv4 subnet utilities', () => {
  it('converts IPv4 addresses without signed integer drift', () => {
    const value = ipToNumber('192.168.35.187')
    expect(numberToIp(value)).toBe('192.168.35.187')
  })

  it('normalizes a CIDR to its network address', () => {
    expect(normalizeCidr('192.168.35.187/24')).toBe('192.168.35.0/24')
    expect(parseCidr('10.20.31.4/20')).toMatchObject({ prefix: 20 })
  })

  it('enumerates host addresses and excludes network and broadcast addresses', () => {
    expect(enumerateHosts('192.168.1.0/30')).toEqual(['192.168.1.1', '192.168.1.2'])
  })

  it('does not expand networks larger than the scan boundary', () => {
    expect(enumerateHosts('10.0.0.0/16')).toEqual([])
    expect(enumerateHosts('10.0.0.0/20')).toHaveLength(4094)
  })

  it('recognizes RFC1918 address ranges', () => {
    expect(isPrivateIpv4('10.1.2.3')).toBe(true)
    expect(isPrivateIpv4('172.31.255.254')).toBe(true)
    expect(isPrivateIpv4('192.168.1.1')).toBe(true)
    expect(isPrivateIpv4('8.8.8.8')).toBe(false)
  })
})
