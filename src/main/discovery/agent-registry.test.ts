import { describe, expect, it, vi } from 'vitest'
import { AgentRegistry } from './agent-registry'

describe('AgentRegistry', () => {
  const scannableAddresses = new Set([
    '10.0.0.20',
    '192.168.1.10',
    '192.168.1.20',
    '192.168.34.40',
    '192.168.36.21'
  ])

  it('accepts only a valid discovery response', () => {
    const registry = new AgentRegistry()
    expect(
      registry.upsert({ hostname: 'web-server', httpPort: 8600 }, '8.8.8.8', 'tcp-scan', scannableAddresses)
    ).toBeNull()
    expect(registry.upsert({ hostname: 'edge-a' }, '192.168.1.10', 'multicast', scannableAddresses)).toBeNull()
  })

  it('uses the packet sender as the primary management address', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1000)
    const registry = new AgentRegistry()
    const update = registry.upsert(
      {
        hostname: 'edge-a',
        httpPort: 8600,
        ip: ['172.17.0.2', '192.168.1.20'],
        others: { version: '2.12' }
      },
      '192.168.1.20',
      'multicast',
      scannableAddresses
    )

    expect(update?.isNew).toBe(true)
    expect(update?.agent.managementUrl).toBe('http://192.168.1.20:8600')
    expect(update?.agent.addresses).toContain('192.168.1.20')
    expect(update?.agent.metadata).toEqual({ version: '2.12' })
  })

  it('merges multicast and TCP observations for the same gateway', () => {
    const registry = new AgentRegistry()
    registry.upsert(
      { hostname: 'edge-a', httpPort: 8600, ip: ['192.168.1.20'] },
      '192.168.1.20',
      'multicast',
      scannableAddresses
    )
    const update = registry.upsert(
      { hostname: 'edge-a', httpPort: 8600, ip: ['192.168.1.20', '10.0.0.20'] },
      '10.0.0.20',
      'tcp-scan',
      scannableAddresses
    )

    expect(update?.isNew).toBe(false)
    expect(registry.values()).toHaveLength(1)
    expect(update?.agent.sources).toEqual(['multicast', 'tcp-scan'])
  })

  it('does not merge different gateways through a shared container address', () => {
    const registry = new AgentRegistry()
    registry.upsert(
      { hostname: 'gateway-34', httpPort: 8600, ip: ['172.18.0.1', '192.168.34.40'] },
      '192.168.34.40',
      'multicast',
      scannableAddresses
    )
    registry.upsert(
      { hostname: 'gateway-36', httpPort: 8600, ip: ['172.18.0.1', '192.168.36.21'] },
      '192.168.36.21',
      'multicast',
      scannableAddresses
    )

    expect(registry.values()).toHaveLength(2)
    expect(registry.values().map((agent) => agent.hostname)).toEqual(['gateway-34', 'gateway-36'])
    expect(registry.values().flatMap((agent) => agent.addresses)).not.toContain('172.18.0.1')
  })
})
