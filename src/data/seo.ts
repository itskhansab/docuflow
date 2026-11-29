import { tools } from './tools'

export const SITE_URL = 'https://docuflow-two-navy.vercel.app'

const infoPaths = ['/privacy', '/security', '/about', '/faq', '/terms']

export const indexablePaths = new Set<string>([
  '/',
  ...tools.map((tool) => `/tools/${tool.slug}`),
  ...infoPaths,
])

export function canonicalUrlForPath(pathname: string): string | null {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')
  if (!indexablePaths.has(normalized)) return null
  return `${SITE_URL}${normalized}`
}
