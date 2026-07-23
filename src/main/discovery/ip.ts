export interface ParsedCidr {
  address: string
  prefix: number
  network: number
  broadcast: number
}

export function ipToNumber(ip: string): number {
  const octets = ip.split('.')
  if (octets.length !== 4) {
    throw new Error(`Invalid IPv4 address: ${ip}`)
  }

  const values = octets.map((octet) => Number(octet))
  if (values.some((value) => !Number.isInteger(value) || value < 0 || value > 255)) {
    throw new Error(`Invalid IPv4 address: ${ip}`)
  }

  return values.reduce((result, value) => ((result << 8) | value) >>> 0, 0)
}

export function numberToIp(value: number): string {
  const normalized = value >>> 0
  return [24, 16, 8, 0].map((shift) => (normalized >>> shift) & 255).join('.')
}

export function parseCidr(cidr: string): ParsedCidr {
  const [address, prefixText] = cidr.split('/')
  const prefix = Number(prefixText)
  if (!address || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    throw new Error(`Invalid IPv4 CIDR: ${cidr}`)
  }

  const addressNumber = ipToNumber(address)
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
  const network = (addressNumber & mask) >>> 0
  const broadcast = (network | (~mask >>> 0)) >>> 0
  return { address, prefix, network, broadcast }
}

export function isPrivateIpv4(ip: string): boolean {
  const value = ipToNumber(ip)
  return (
    (value >= ipToNumber('10.0.0.0') && value <= ipToNumber('10.255.255.255')) ||
    (value >= ipToNumber('172.16.0.0') && value <= ipToNumber('172.31.255.255')) ||
    (value >= ipToNumber('192.168.0.0') && value <= ipToNumber('192.168.255.255'))
  )
}

export function normalizeCidr(cidr: string): string {
  const parsed = parseCidr(cidr)
  return `${numberToIp(parsed.network)}/${parsed.prefix}`
}

export function enumerateHosts(cidr: string, maxHosts = 4094): string[] {
  const { prefix, network, broadcast } = parseCidr(cidr)
  if (prefix < 20 || prefix > 30) {
    return []
  }

  const count = broadcast - network - 1
  if (count <= 0 || count > maxHosts) {
    return []
  }

  return Array.from({ length: count }, (_, index) => numberToIp(network + index + 1))
}
