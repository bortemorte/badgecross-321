import { useState } from 'react'
import type { Team } from '../types/game'
import { HIDDEN_LOGO_TEAMS, SHOW_LOGOS } from '../config'

export default function TeamLogo({ team, size = 96 }: { team: Team; size?: number }) {
  const [failed, setFailed] = useState(false)
  if (failed || !team.logoUrl || !SHOW_LOGOS || HIDDEN_LOGO_TEAMS.includes(team.id)) {
    return (
      <div
        style={{ width: size, height: size }}
        className="grid shrink-0 place-items-center rounded-full border-2 border-emerald-300/50 bg-gradient-to-br from-emerald-700 to-slate-900 font-black tracking-wider text-emerald-100 shadow-[0_0_24px_rgba(52,211,153,0.3)]"
        role="img"
        aria-label={team.name}
      >
        <span style={{ fontSize: size * 0.28 }}>{team.shortName}</span>
      </div>
    )
  }
  return (
    <img
      src={team.logoUrl}
      alt={team.name}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      loading="eager"
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]"
    />
  )
}
