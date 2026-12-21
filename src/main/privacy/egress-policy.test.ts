import { describe, expect, it } from 'vitest'
import { isBlockedUrl } from './egress-policy'

describe('egress policy', () => {
  it('blocks developer servers and updater feed, allows providers', () => {
    expect(isBlockedUrl('https://us.i.posthog.com/batch')).toBe(true)
    expect(isBlockedUrl('https://login.onorca.dev/device')).toBe(true)
    expect(isBlockedUrl('https://orca.dev/v1/feedback')).toBe(true)
    expect(isBlockedUrl('https://evilorca.dev/')).toBe(false)
    expect(
      isBlockedUrl('https://github.com/stablyai/orca/releases/latest/download/latest.yml')
    ).toBe(true)
    expect(isBlockedUrl('https://api.github.com/repos/stablyai/orca/releases/latest')).toBe(true)
    expect(isBlockedUrl('https://github.com/jacob8092/orca-custom')).toBe(false)
    expect(isBlockedUrl('https://api.anthropic.com/v1/messages')).toBe(false)
    expect(isBlockedUrl('http://127.0.0.1:1234/hook')).toBe(false)
  })
})
