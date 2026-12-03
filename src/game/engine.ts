import { getSharedPlayers, teamsForDifficulty, type Era } from '../data'
import type { Team, Tier } from '../types/game'

export interface Player {
  id: string
  name: string
}

export interface Settings {
  mode: 'party' | 'solo'
  /** Era filter applied to the shared-player pool. */
  era: Era
  /** Solo round time in seconds; 0 = unlimited. */
  soloSeconds: number
  players: Player[]
  difficulty: Tier
  target: number
  seconds: number
  /** Mod A: only pairs with at least one shared player. Mod B: any pair. */
  requireShared: boolean
}

export type Pair = [Team, Team]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Every unique team pair for the setup, shuffled. Consumed one by one so pairs never repeat. */
export function buildPairQueue(s: Settings): Pair[] {
  const pool = teamsForDifficulty(s.difficulty)
  const pairs: Pair[] = []
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      if ((s.requireShared || s.mode === 'solo') && getSharedPlayers(pool[i].id, pool[j].id, s.era).length === 0) continue
      // random left/right order
      pairs.push(Math.random() < 0.5 ? [pool[i], pool[j]] : [pool[j], pool[i]])
    }
  }
  return shuffle(pairs)
}

export function poolSize(d: Tier) {
  return teamsForDifficulty(d).length
}

/** Winner rule: top score reached target AND leader is unique (otherwise sudden-death continues). */
export function findWinners(scores: Record<string, number>, target: number): string[] {
  const entries = Object.entries(scores)
  const max = Math.max(...entries.map(([, v]) => v))
  if (max < target) return []
  const leaders = entries.filter(([, v]) => v === max).map(([k]) => k)
  return leaders.length === 1 ? leaders : []
}

export function topScorers(scores: Record<string, number>): string[] {
  const max = Math.max(...Object.values(scores))
  return Object.keys(scores).filter((k) => scores[k] === max)
}

let uid = 0
export const newId = () => `p${Date.now().toString(36)}${uid++}`
