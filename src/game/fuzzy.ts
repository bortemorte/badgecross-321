import type { SharedPlayer } from '../types/game'

const SPECIAL: Record<string, string> = { ø: 'o', đ: 'd', ł: 'l', æ: 'ae', œ: 'oe', ß: 'ss', ı: 'i', þ: 'th', ð: 'd' }

/** Lowercase, strip accents / Turkish letters, keep only a-z0-9 and single spaces. */
export function normalize(s: string): string {
  return s
    .toLocaleLowerCase('en')
    .replace(/[øđłæœßıþð]/g, (c) => SPECIAL[c])
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[b.length]
}

export const similarity = (a: string, b: string) => {
  const m = Math.max(a.length, b.length)
  return m === 0 ? 1 : 1 - levenshtein(a, b) / m
}

/**
 * Best matching player index for the guess (>= threshold), or -1.
 * Candidates: full name, or surname alone when that surname is unique in the list.
 */
export function matchPlayer(guess: string, players: SharedPlayer[], threshold = 0.75): number {
  const g = normalize(guess)
  if (g.length < 3) return -1
  const names = players.map((p) => normalize(p.playerName))
  const surname = (n: string) => n.split(' ').slice(-1)[0]
  const counts = new Map<string, number>()
  names.forEach((n) => counts.set(surname(n), (counts.get(surname(n)) ?? 0) + 1))
  let best = -1
  let bestScore = 0
  names.forEach((n, i) => {
    let sc = similarity(g, n)
    const sn = surname(n)
    if (counts.get(sn) === 1) sc = Math.max(sc, similarity(g, sn))
    if (sc > bestScore) {
      bestScore = sc
      best = i
    }
  })
  return bestScore >= threshold ? best : -1
}
