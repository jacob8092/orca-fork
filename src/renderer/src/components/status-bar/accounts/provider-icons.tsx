// Custom build: no third-party provider logos; each provider gets a neutral letter glyph.
import React from 'react'
import { AgentLetterIcon } from '@/components/agent/icons/agent-icon-glyphs'

type IconProps = { size?: number; className?: string; monochrome?: boolean }

const letterIcon =
  (letter: string) =>
  ({ size = 14, className }: IconProps): React.JSX.Element => (
    <AgentLetterIcon letter={letter} size={size} className={className} />
  )

export const OpenAIIcon = letterIcon('O')
export const MiniMaxIcon = letterIcon('M')
export const OpenCodeGoIcon = letterIcon('G')
export const ClaudeIcon = letterIcon('C')
export const DroidIcon = letterIcon('D')
