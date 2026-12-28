/** The site has one address, and `www` only leads to it. */
export function leaveWww(address: string, mainAddress: string): Response | undefined {
  const url = new URL(address)
  const { protocol, hostname } = new URL(mainAddress)
  if (url.hostname !== `www.${hostname}`) return undefined

  // Not a new URL out of the path: `//evil.com` would become the host.
  url.protocol = protocol
  url.hostname = hostname
  return Response.redirect(url.href, 301)
}
