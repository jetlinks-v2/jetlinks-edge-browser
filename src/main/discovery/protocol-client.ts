import dgram, { type RemoteInfo, type Socket } from 'node:dgram'
import type { NetworkInterfaceInfo } from '../../shared/contracts'
import type { AgentDiscoveryPayload } from './agent-registry'

const multicastAddress = '239.255.255.250'
const discoveryPort = 18481
const discoveryMessage = Buffer.from('discovery')

export type DiscoveryPacketListener = (payload: AgentDiscoveryPayload, remote: RemoteInfo) => void

export class DiscoveryProtocolClient {
  private socket: Socket | null = null
  private binding: Promise<void> | null = null
  private closeRequested = false

  constructor(private readonly listener: DiscoveryPacketListener) {}

  async open(): Promise<void> {
    if (this.socket) {
      return
    }
    this.closeRequested = false
    const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true })
    this.socket = socket
    socket.on('message', (message, remote) => this.handleMessage(message, remote))
    socket.on('error', (error) => console.warn('Discovery UDP socket error:', error))
    const binding = new Promise<void>((resolve, reject) => {
      socket.once('listening', resolve)
      socket.once('error', reject)
      socket.bind(0, '0.0.0.0')
    })
    this.binding = binding
    try {
      await binding
    } catch (error) {
      if (this.socket === socket) {
        this.socket = null
      }
      socket.removeAllListeners()
      throw error
    } finally {
      if (this.binding === binding) {
        this.binding = null
      }
    }

    // close() can be called while bind is pending. Defer disposal until the socket is listening.
    if (this.closeRequested || this.socket !== socket) {
      if (this.socket === socket) {
        this.socket = null
      }
      closeSocket(socket)
      return
    }
    socket.setBroadcast(true)
    socket.setMulticastTTL(1)
  }

  async discoverMulticast(interfaces: NetworkInterfaceInfo[], signal: AbortSignal): Promise<void> {
    for (let attempt = 0; attempt < 3 && !signal.aborted; attempt += 1) {
      if (interfaces.length === 0) {
        await this.send(multicastAddress)
      } else {
        for (const networkInterface of interfaces) {
          if (signal.aborted) {
            return
          }
          try {
            this.socket?.setMulticastInterface(networkInterface.address)
            await this.send(multicastAddress)
          } catch (error) {
            console.warn(`Unable to send multicast through ${networkInterface.name}:`, error)
          }
        }
      }
      await abortableDelay(700, signal)
    }
  }

  async query(host: string): Promise<void> {
    await this.send(host)
  }

  close(): void {
    this.closeRequested = true
    const socket = this.socket
    if (!socket || this.binding) {
      return
    }
    this.socket = null
    closeSocket(socket)
  }

  private async send(host: string): Promise<void> {
    const socket = this.socket
    if (!socket) {
      throw new Error('Discovery protocol client is not open')
    }
    await new Promise<void>((resolve, reject) => {
      socket.send(discoveryMessage, discoveryPort, host, (error) => (error ? reject(error) : resolve()))
    })
  }

  private handleMessage(message: Buffer, remote: RemoteInfo): void {
    try {
      const payload = JSON.parse(message.toString('utf8')) as AgentDiscoveryPayload
      this.listener(payload, remote)
    } catch {
      // The multicast address can carry unrelated SSDP-like traffic; only valid JSON agent payloads matter.
    }
  }
}

function closeSocket(socket: Socket): void {
  socket.removeAllListeners()
  socket.close()
}

export function abortableDelay(durationMs: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    const timer = setTimeout(done, durationMs)
    signal.addEventListener('abort', done, { once: true })
    function done(): void {
      clearTimeout(timer)
      signal.removeEventListener('abort', done)
      resolve()
    }
  })
}
