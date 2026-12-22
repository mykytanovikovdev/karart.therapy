/**
 * Who a rate limit is counted for.
 *
 * An IPv6 subscriber gets a whole /64 network, so counting single addresses would let one person
 * start over with a new address every time.
 */
export function clientKey(ip: string): string {
  if (!ip.includes(':')) return ip

  const [head = '', tail = ''] = ip.toLowerCase().split('::')
  const left = head.split(':').filter(Boolean)
  const right = tail.split(':').filter(Boolean)
  const groups = ip.includes('::')
    ? [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
    : left

  const network = groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, ''))
  return `${network.join(':')}::/64`
}
