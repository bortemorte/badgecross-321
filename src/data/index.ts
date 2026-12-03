import type { ConnectionMap, SharedPlayer, Team, Tier } from '../types/game'
import teamsJson from './teams.json'

export const teams = teamsJson as Team[]

/**
 * Connections are ~4 MB, so they are NOT bundled: they live in public/data/connections.json
 * and are fetched once at startup (see loadConnections / useConnections in App).
 */
let connections: ConnectionMap = {}
let loading: Promise<void> | null = null

export function loadConnections(): Promise<void> {
  loading ??= fetch(`${import.meta.env.BASE_URL}data/connections.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`connections.json: HTTP ${r.status}`)
      return r.json() as Promise<ConnectionMap>
    })
    .then((data) => {
      connections = data
    })
    .catch((e) => {
      loading = null // allow retry
      throw e
    })
  return loading
}

export const teamById = new Map(teams.map((t) => [t.id, t]))

/**
 * Build the pair key. Always build keys from two ids - never split a key on "_",
 * because ids themselves contain underscores (e.g. "real_madrid").
 */
export const pairKey = (a: string, b: string) => (a < b ? `${a}_${b}` : `${b}_${a}`)

export type Era = 'all' | 'modern'
export const MODERN_FROM = 1990

/** Last year covered by a years string ("1991–1996, 2007–2008", "2004", "2024–" = ongoing). */
export function lastYear(years: string): number {
  let last = 0
  for (const m of years.matchAll(/(\d{4})(–(\d{4})?)?/g)) {
    const end = m[2] ? (m[3] ? Number(m[3]) : Infinity) : Number(m[1])
    last = Math.max(last, end)
  }
  return last
}

/** Modern era: the player was at one of the two clubs in 1990 or later. */
export const isModern = (p: SharedPlayer) =>
  lastYear(p.team1Years) >= MODERN_FROM || lastYear(p.team2Years) >= MODERN_FROM

/** Shared players between two teams (optionally era-filtered), with years oriented as (teamA, teamB). */
export function getSharedPlayers(a: string, b: string, era: Era = 'all') {
  let list: SharedPlayer[] = connections[pairKey(a, b)] ?? []
  if (era === 'modern') list = list.filter(isModern)
  return a < b
    ? list
    : list.map((p) => ({ ...p, team1Years: p.team2Years, team2Years: p.team1Years }))
}

/** Difficulty pools are cumulative: easy ⊂ medium ⊂ hard. */
const TIER_ORDER: Tier[] = ['easy', 'medium', 'hard']
export const teamsForDifficulty = (d: Tier) =>
  teams.filter((t) => TIER_ORDER.indexOf(t.tier) <= TIER_ORDER.indexOf(d))
