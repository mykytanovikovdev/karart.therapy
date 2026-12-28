import { describe, expect, it } from 'vitest'

import { clientKey } from '@/security/client-key'

describe('clientKey', () => {
  it('keeps IPv4 addresses apart', () => {
    expect(clientKey('203.0.113.7')).toBe('203.0.113.7')
    expect(clientKey('203.0.113.8')).not.toBe(clientKey('203.0.113.7'))
  })

  it('counts the whole IPv6 /64 network as one visitor', () => {
    const key = clientKey('2001:db8:1:2:aaaa:bbbb:cccc:dddd')

    expect(key).toBe('2001:db8:1:2::/64')
    expect(clientKey('2001:db8:1:2::1')).toBe(key)
    expect(clientKey('2001:0DB8:0001:0002:0:0:0:5')).toBe(key)
    expect(clientKey('2001:db8:1:3::1')).not.toBe(key)
  })

  it('expands shortened addresses before cutting them', () => {
    expect(clientKey('2001:db8::1')).toBe('2001:db8:0:0::/64')
    expect(clientKey('::1')).toBe('0:0:0:0::/64')
  })
})
