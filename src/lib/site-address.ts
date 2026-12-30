/** The full address of a page: in the main domain, wherever the request came from. */
export const siteAddress = (path: string): string => new URL(path, process.env.SERVER_URL).href
