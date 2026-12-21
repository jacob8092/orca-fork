// Custom build: no data goes to the original developer's servers. Agent providers stay reachable.
const BLOCKED_DOMAINS = [
  'orca.dev',
  'onorca.dev',
  'posthog.com',
  'sentry.io',
  'sentry.dev',
  'stably.ai'
]

// Updater feed and release assets live under this GitHub repo.
const BLOCKED_GITHUB_PATH = /^\/(repos\/|orgs\/|users\/)?stablyai(\/|$)/i

export function isBlockedHost(host: string): boolean {
  const h = host.toLowerCase().replace(/\.$/, '')
  return BLOCKED_DOMAINS.some((d) => h === d || h.endsWith(`.${d}`))
}

export function isBlockedUrl(raw: string): boolean {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return false
  }
  if (
    url.protocol !== 'http:' &&
    url.protocol !== 'https:' &&
    url.protocol !== 'ws:' &&
    url.protocol !== 'wss:'
  ) {
    return false
  }
  if (isBlockedHost(url.hostname)) {
    return true
  }
  const h = url.hostname.toLowerCase()
  return (
    (h === 'github.com' || h.endsWith('.githubusercontent.com') || h === 'api.github.com') &&
    BLOCKED_GITHUB_PATH.test(url.pathname)
  )
}
