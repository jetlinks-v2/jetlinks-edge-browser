import { execFile } from 'node:child_process'
import os from 'node:os'
import { promisify } from 'node:util'
import type { NetworkInterfaceInfo, ScanSubnet } from '../../shared/contracts'
import { isPrivateIpv4, normalizeCidr, parseCidr } from './ip'

const execFileAsync = promisify(execFile)

interface WindowsRoute {
  DestinationPrefix?: string
  InterfaceAlias?: string
}

export interface NetworkSnapshot {
  interfaces: NetworkInterfaceInfo[]
  subnets: ScanSubnet[]
}

export async function discoverNetworks(): Promise<NetworkSnapshot> {
  const interfaces = getLocalInterfaces()
  const interfaceSubnets = interfaces
    .map<ScanSubnet>((item) => ({
      cidr: normalizeCidr(item.cidr),
      source: 'interface',
      interfaceName: item.name
    }))
    .filter((item) => isScannableSubnet(item.cidr))

  const routeSubnets = process.platform === 'win32' ? await getWindowsRouteSubnets() : []
  const subnets = deduplicateSubnets([...interfaceSubnets, ...routeSubnets])
  return { interfaces, subnets }
}

export function getLocalInterfaces(): NetworkInterfaceInfo[] {
  const result: NetworkInterfaceInfo[] = []
  for (const [name, addresses] of Object.entries(os.networkInterfaces())) {
    if (!addresses || isVirtualInterface(name)) {
      continue
    }
    for (const address of addresses) {
      if (address.family !== 'IPv4' || address.internal || !address.cidr) {
        continue
      }
      const prefix = parseCidr(address.cidr).prefix
      result.push({ name, address: address.address, cidr: address.cidr, prefix })
    }
  }
  return result
}

async function getWindowsRouteSubnets(): Promise<ScanSubnet[]> {
  const command = [
    'Get-NetRoute -AddressFamily IPv4 -PolicyStore ActiveStore',
    'Select-Object DestinationPrefix,InterfaceAlias',
    'ConvertTo-Json -Compress'
  ].join(' | ')

  try {
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', command],
      { windowsHide: true, timeout: 5000, encoding: 'utf8' }
    )
    if (!stdout.trim()) {
      return []
    }
    const parsed = JSON.parse(stdout.trim()) as WindowsRoute | WindowsRoute[]
    const routes = Array.isArray(parsed) ? parsed : [parsed]
    return routes.flatMap((route) => {
      const cidr = route.DestinationPrefix
      if (!cidr || !isScannableSubnet(cidr)) {
        return []
      }
      return [{ cidr: normalizeCidr(cidr), source: 'route', interfaceName: route.InterfaceAlias }]
    })
  } catch (error) {
    console.warn('Unable to enumerate Windows routes:', error)
    return []
  }
}

function isScannableSubnet(cidr: string): boolean {
  try {
    const { address, prefix } = parseCidr(cidr)
    return prefix >= 20 && prefix <= 30 && isPrivateIpv4(address)
  } catch {
    return false
  }
}

function deduplicateSubnets(subnets: ScanSubnet[]): ScanSubnet[] {
  const result = new Map<string, ScanSubnet>()
  for (const subnet of subnets) {
    const current = result.get(subnet.cidr)
    if (!current || (current.source === 'route' && subnet.source === 'interface')) {
      result.set(subnet.cidr, subnet)
    }
  }
  return [...result.values()]
}

function isVirtualInterface(name: string): boolean {
  return /vEthernet|WSL|Docker|VirtualBox|VMware|Hyper-V|Loopback/i.test(name)
}
