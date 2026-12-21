import type React from 'react'
import { getAgentLabel } from '../../../lib/agent-catalog/agent-catalog'
import type { TerminalAgent } from '../../../../../shared/agent-status/identity/terminal-agent'
import { AgentLetterIcon } from './agent-icon-glyphs'

// Custom build: no provider logos and no favicon fetches; every agent shows its first letter.
export function AgentIcon({
  agent,
  size = 14,
  className
}: {
  agent: TerminalAgent | null | undefined
  size?: number
  className?: string
  monochrome?: boolean
}): React.JSX.Element {
  return (
    <AgentLetterIcon
      letter={agent ? getAgentLabel(agent).charAt(0).toUpperCase() : '?'}
      size={size}
      className={className}
    />
  )
}
