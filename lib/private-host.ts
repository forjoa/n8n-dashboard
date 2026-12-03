/**
 * True when a URL hostname points at a loopback, private, link-local or otherwise
 * internal address. The hosted dashboard proxies requests to a user-supplied n8n URL,
 * so these must be refused to avoid server-side request forgery.
 *
 * Expects `new URL(...).hostname`: the WHATWG parser already normalises numeric IPv4
 * forms (`2130706433`, `0x7f.1`, `127.1`) to dotted quads and wraps IPv6 in brackets.
 */
export function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (h === '' || h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.internal') || h.endsWith('.local')) return true
  if (h.includes(':')) return isPrivateIPv6(h)
  return isPrivateIPv4(h)
}

function isPrivateIPv4(h: string): boolean {
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (!m) return false
  const [a, b] = [Number(m[1]), Number(m[2])]
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local, cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224 // multicast and reserved
  )
}

function isPrivateIPv6(h: string): boolean {
  if (h === '::' || h === '::1') return true
  // IPv4-mapped (::ffff:7f00:1 or ::ffff:127.0.0.1): judge the embedded IPv4 address.
  const mapped = h.match(/^::ffff:(?:(\d+\.\d+\.\d+\.\d+)|([0-9a-f]{1,4}):([0-9a-f]{1,4}))$/)
  if (mapped) {
    if (mapped[1]) return isPrivateIPv4(mapped[1])
    const hi = parseInt(mapped[2], 16)
    const lo = parseInt(mapped[3], 16)
    return isPrivateIPv4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`)
  }
  const first = parseInt(h.split(':')[0] || '0', 16)
  return (
    (first & 0xfe00) === 0xfc00 || // unique local fc00::/7
    (first & 0xffc0) === 0xfe80 || // link-local fe80::/10
    (first & 0xff00) === 0xff00 // multicast
  )
}
