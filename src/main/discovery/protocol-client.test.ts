import { describe, expect, it } from 'vitest'
import { DiscoveryProtocolClient } from './protocol-client'

describe('DiscoveryProtocolClient lifecycle', () => {
  it('can stop while the UDP socket is binding', async () => {
    const client = new DiscoveryProtocolClient(() => undefined)
    const opening = client.open()

    client.close()

    await expect(opening).resolves.toBeUndefined()
    await expect(client.query('127.0.0.1')).rejects.toThrow('Discovery protocol client is not open')
  })
})
