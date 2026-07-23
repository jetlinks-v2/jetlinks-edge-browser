import { EventEmitter } from 'node:events'
import type {
  EdgeAgent,
  ScanCompleteEvent,
  ScanErrorEvent,
  ScanProgressEvent,
  ScanStartedEvent
} from '../../shared/contracts'
import { AgentRegistry } from './agent-registry'
import { enumerateHosts } from './ip'
import { discoverNetworks } from './network'
import { abortableDelay, DiscoveryProtocolClient } from './protocol-client'
import { scanHosts } from './tcp-scan'

const agentHttpPort = 8600

export interface EdgeDiscoveryScannerEvents {
  started: [ScanStartedEvent]
  progress: [ScanProgressEvent]
  agent: [EdgeAgent]
  complete: [ScanCompleteEvent]
  error: [ScanErrorEvent]
}

export class EdgeDiscoveryScanner extends EventEmitter<EdgeDiscoveryScannerEvents> {
  private readonly registry = new AgentRegistry()
  private abortController: AbortController | null = null
  private protocolClient: DiscoveryProtocolClient | null = null
  private running = false

  getAgents(): EdgeAgent[] {
    return this.registry.values()
  }

  async start(): Promise<void> {
    if (this.running) {
      this.stop()
    }

    this.running = true
    this.registry.clear()
    const abortController = new AbortController()
    const tcpReachable = new Set<string>()
    this.abortController = abortController
    const startedAt = Date.now()
    let scannedHosts = 0
    let protocolClient: DiscoveryProtocolClient | null = null

    try {
      const network = await discoverNetworks()
      if (abortController.signal.aborted || this.abortController !== abortController) {
        return
      }
      const seenHosts = new Set<string>()
      const hostsBySubnet = network.subnets.map((subnet) => ({
        subnet,
        hosts: enumerateHosts(subnet.cidr).filter((host) => {
          if (seenHosts.has(host)) {
            return false
          }
          seenHosts.add(host)
          return true
        })
      }))
      const totalHosts = hostsBySubnet.reduce((total, item) => total + item.hosts.length, 0)
      this.emit('started', { interfaces: network.interfaces, subnets: network.subnets, totalHosts })

      const client = new DiscoveryProtocolClient((payload, remote) => {
        // A stopped scan may still have queued socket callbacks; only the active scan may publish results.
        if (abortController.signal.aborted || this.abortController !== abortController) {
          return
        }
        const source = tcpReachable.has(remote.address) ? 'tcp-scan' : 'multicast'
        const update = this.registry.upsert(payload, remote.address, source, seenHosts)
        if (update) {
          this.emit('agent', { ...update.agent })
        }
      })
      protocolClient = client
      this.protocolClient = client
      await client.open()
      const multicastTask = client.discoverMulticast(network.interfaces, abortController.signal)

      for (const item of hostsBySubnet) {
        if (abortController.signal.aborted) {
          break
        }
        const offset = scannedHosts
        scannedHosts += await scanHosts(item.hosts, agentHttpPort, {
          concurrency: 64,
          timeoutMs: 600,
          signal: abortController.signal,
          onReachable: async (host) => {
            tcpReachable.add(host)
            await client.query(host)
          },
          onProgress: (completed) => {
            if (abortController.signal.aborted || this.abortController !== abortController) {
              return
            }
            this.emit('progress', {
              scanned: offset + completed,
              total: totalHosts,
              subnet: item.subnet.cidr
            })
          }
        })
      }

      await multicastTask
      await abortableDelay(1200, abortController.signal)
      if (!abortController.signal.aborted && this.abortController === abortController) {
        this.emit('complete', {
          agents: this.getAgents(),
          scannedHosts,
          durationMs: Date.now() - startedAt
        })
      }
    } catch (error) {
      if (!abortController.signal.aborted && this.abortController === abortController) {
        const message = error instanceof Error ? error.message : String(error)
        this.emit('error', { message })
      }
    } finally {
      protocolClient?.close()
      if (this.abortController === abortController) {
        this.running = false
        this.protocolClient = null
        this.abortController = null
      }
    }
  }

  stop(): void {
    this.abortController?.abort()
    this.protocolClient?.close()
    this.protocolClient = null
    this.abortController = null
    this.running = false
  }
}
