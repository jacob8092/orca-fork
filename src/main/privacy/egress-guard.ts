import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import { app, session } from 'electron'
import { isBlockedHost, isBlockedUrl } from './egress-policy'

const BLOCKED_CODE = 'ORCA_EGRESS_BLOCKED'

function blockedError(target: string): Error {
  return Object.assign(new Error(`Blocked outbound connection to ${target} (privacy policy)`), {
    code: BLOCKED_CODE
  })
}

function installNodeGuard(): void {
  // dns.lookup is what net/tls/undici call for hostnames, so this covers fetch, http(s) and ws.
  const realLookup = dns.lookup
  const guarded = ((hostname: string, ...rest: unknown[]) => {
    if (isBlockedHost(hostname)) {
      const cb = rest.at(-1)
      if (typeof cb === 'function') {
        process.nextTick(() => (cb as (e: Error) => void)(blockedError(hostname)))
        return {}
      }
    }
    return (realLookup as (...a: unknown[]) => unknown)(hostname, ...rest)
  }) as typeof dns.lookup
  Object.defineProperty(guarded, '__promisify__', {
    value: (dns.lookup as never as { __promisify__: unknown }).__promisify__
  })
  dns.lookup = guarded

  // dns.lookup only sees hostnames; node http(s) also needs the full URL to catch github.com/stablyai paths.
  for (const [mod, scheme] of [
    [http, 'http:'],
    [https, 'https:']
  ] as const) {
    for (const name of ['request', 'get'] as const) {
      const real = mod[name] as (...a: unknown[]) => unknown
      ;(mod as unknown as Record<string, unknown>)[name] = (...args: unknown[]) => {
        const first = args[0]
        const opts = (typeof first === 'string' || first instanceof URL ? args[1] : first) as
          | { hostname?: string; host?: string; path?: string }
          | undefined
        const target =
          typeof first === 'string' || first instanceof URL
            ? String(first)
            : `${scheme}//${opts?.hostname ?? opts?.host ?? ''}${opts?.path ?? '/'}`
        if (isBlockedUrl(target)) {
          throw blockedError(target)
        }
        return real.apply(mod, args)
      }
    }
  }

  const realFetch = globalThis.fetch
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (isBlockedUrl(url)) {
      return Promise.reject(blockedError(url))
    }
    return realFetch(input, init)
  }) as typeof fetch
}

function guardSession(ses: Electron.Session): void {
  ses.webRequest.onBeforeRequest((details, callback) => {
    callback({ cancel: isBlockedUrl(details.url) })
  })
}

/** Must run before any other main-process code can open a connection. */
export function installEgressGuard(): void {
  installNodeGuard()
  app.on('session-created', guardSession)
  if (app.isReady()) {
    guardSession(session.defaultSession)
  } else {
    void app.whenReady().then(() => guardSession(session.defaultSession))
  }
}
