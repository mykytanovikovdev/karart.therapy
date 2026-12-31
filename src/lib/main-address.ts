/** The site has one address. `www` and an unencrypted connection only lead to it. */
export function leadToMainAddress(address: string, mainAddress: string): Response | undefined {
  const url = new URL(address)
  const { protocol, hostname } = new URL(mainAddress)
  const isOurs = url.hostname === hostname || url.hostname === `www.${hostname}`
  if (!isOurs || (url.hostname === hostname && url.protocol === protocol)) return undefined

  // Not a new URL out of the path: `//evil.com` would become the host.
  url.protocol = protocol
  url.hostname = hostname
  return Response.redirect(url.href, 301)
}
