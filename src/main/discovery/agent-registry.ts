import type { DiscoverySource, EdgeAgent } from '../../shared/contracts'
import { isPrivateIpv4 } from './ip'

export interface AgentDiscoveryPayload {
  hostname?: unknown
  ip?: unknown
  httpPort?: unknown
  others?: unknown
}

export interface RegistryUpdate {
  agent: EdgeAgent
  isNew: boolean
}

export class AgentRegistry {
  private readonly agents = new Map<string, EdgeAgent>()

  clear(): void {
    this.agents.clear()
  }

  values(): EdgeAgent[] {
    return [...this.agents.values()]
  }

  upsert(
    payload: AgentDiscoveryPayload,
    remoteAddress: string,
    source: DiscoverySource,
    scannableAddresses: ReadonlySet<string>
  ): RegistryUpdate | null {
    const httpPort = Number(payload.httpPort)
    if (!Number.isInteger(httpPort) || httpPort < 1 || httpPort > 65535) {
      return null
    }

    // Agents often report identical container IPs; only the active scan scope can establish cross-address identity.
    const advertised = Array.isArray(payload.ip)
      ? payload.ip.filter(
          (value): value is string =>
            typeof value === 'string' && isValidPrivateIp(value) && scannableAddresses.has(value)
        )
      : []
    const addresses = [...new Set([remoteAddress, ...advertised].filter(isValidPrivateIp))]
    if (addresses.length === 0) {
      return null
    }

    const existing = this.findByAddress(addresses)
    if (existing) {
      existing.hostname = normalizeHostname(payload.hostname, existing.hostname)
      existing.addresses = [...new Set([...existing.addresses, ...addresses])]
      existing.metadata = normalizeMetadata(payload.others, existing.metadata)
      existing.sources = [...new Set([...existing.sources, source])]
      return { agent: existing, isNew: false }
    }

    const primaryAddress = remoteAddress
    const agent: EdgeAgent = {
      id: `${primaryAddress}:${httpPort}`,
      hostname: normalizeHostname(payload.hostname, primaryAddress),
      addresses,
      httpPort,
      managementUrl: `http://${primaryAddress}:${httpPort}`,
      metadata: normalizeMetadata(payload.others, {}),
      sources: [source],
      foundAt: Date.now()
    }
    this.agents.set(agent.id, agent)
    return { agent, isNew: true }
  }

  private findByAddress(addresses: string[]): EdgeAgent | undefined {
    return this.values().find((agent) => agent.addresses.some((address) => addresses.includes(address)))
  }
}

function normalizeHostname(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function normalizeMetadata(value: unknown, fallback: Record<string, unknown>): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : fallback
}

function isValidPrivateIp(value: string): boolean {
  try {
    return isPrivateIpv4(value)
  } catch {
    return false
  }
}
