export type Tier = 'easy' | 'medium' | 'hard'

export interface Team {
  id: string
  name: string
  shortName: string
  league: string
  country: string
  tier: Tier
  starRating: number
  /** External public URL only (Wikimedia). Crest files are never stored in this repo. */
  logoUrl: string
}

export interface SharedPlayer {
  playerName: string
  /** Years at the alphabetically FIRST team of the pair key. */
  team1Years: string
  /** Years at the alphabetically SECOND team of the pair key. */
  team2Years: string
}

/** Key = `${idA}_${idB}` with idA < idB (alphabetical). */
export type ConnectionMap = Record<string, SharedPlayer[]>
