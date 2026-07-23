import net from 'node:net'

export interface HostScanOptions {
  concurrency: number
  timeoutMs: number
  signal: AbortSignal
  onReachable(host: string): Promise<void> | void
  onProgress(completed: number): void
}

export async function probeTcp(host: string, port: number, timeoutMs: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) {
    return false
  }

  return new Promise((resolve) => {
    const socket = new net.Socket()
    let completed = false

    const finish = (reachable: boolean): void => {
      if (completed) {
        return
      }
      completed = true
      signal.removeEventListener('abort', handleAbort)
      socket.destroy()
      resolve(reachable)
    }
    const handleAbort = (): void => finish(false)

    signal.addEventListener('abort', handleAbort, { once: true })
    socket.setTimeout(timeoutMs)
    socket.once('connect', () => finish(true))
    socket.once('timeout', () => finish(false))
    socket.once('error', () => finish(false))
    socket.connect(port, host)
  })
}

export async function scanHosts(hosts: string[], port: number, options: HostScanOptions): Promise<number> {
  if (hosts.length === 0) {
    return 0
  }

  let cursor = 0
  let completed = 0
  const workerCount = Math.min(options.concurrency, hosts.length)
  const workers = Array.from({ length: workerCount }, async () => {
    while (!options.signal.aborted) {
      const current = cursor
      cursor += 1
      const host = hosts[current]
      if (!host) {
        return
      }

      const reachable = await probeTcp(host, port, options.timeoutMs, options.signal)
      if (reachable && !options.signal.aborted) {
        await options.onReachable(host)
      }
      completed += 1
      if (completed % 20 === 0 || completed === hosts.length) {
        options.onProgress(completed)
      }
    }
  })

  await Promise.all(workers)
  return completed
}
