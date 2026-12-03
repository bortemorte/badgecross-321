import { useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Crown, Home, RotateCcw } from 'lucide-react'
import type { Settings } from '../game/engine'
import type { GameResult } from './Game'
import { sfx } from '../game/sound'
import { Button } from './ui'

const COLORS = ['#34d399', '#fcd34d', '#38bdf8', '#f472b6', '#fb923c', '#a3e635']

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        i,
        x: Math.random() * 100,
        delay: Math.random() * 1.5,
        dur: 2.8 + Math.random() * 2.5,
        rot: Math.random() * 720 - 360,
        c: COLORS[i % COLORS.length],
        w: 6 + Math.random() * 6,
      })),
    [],
  )
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      {bits.map((b) => (
        <motion.span
          key={b.i}
          initial={{ y: -40, opacity: 1, rotate: 0 }}
          animate={{ y: '110vh', rotate: b.rot, opacity: [1, 1, 0.8] }}
          transition={{ duration: b.dur, delay: b.delay, repeat: Infinity, ease: 'linear' }}
          style={{ left: `${b.x}%`, width: b.w, height: b.w * 1.6, background: b.c }}
          className="absolute top-0 rounded-sm"
        />
      ))}
    </div>
  )
}

export default function Winner({
  settings,
  result,
  onReplay,
  onLobby,
}: {
  settings: Settings
  result: GameResult
  onReplay: () => void
  onLobby: () => void
}) {
  useEffect(() => sfx.win(), [])
  const ranked = [...settings.players].sort((a, b) => result.scores[b.id] - result.scores[a.id])
  const winners = ranked.filter((p) => result.winners.includes(p.id))
  const heights = ['h-40', 'h-28', 'h-20']
  const podium = [ranked[1], ranked[0], ranked[2]].filter(Boolean)

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-6 px-4 py-10 text-center">
      <Confetti />
      <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring' }}>
        <Crown className="mx-auto size-16 text-link drop-shadow-[0_0_20px_rgba(245,197,66,0.8)]" />
      </motion.div>
      <div>
        <p className="text-sm tracking-widest text-emerald-300 uppercase">
          {result.exhausted ? 'Takım çiftleri tükendi' : 'Maçın Kazananı'}
        </p>
        <h1 className="neon-text mt-1 text-4xl font-black sm:text-6xl">{winners.map((w) => w.name).join(' & ')}</h1>
      </div>

      <div className="flex w-full items-end justify-center gap-2">
        {podium.map((p) => {
          const rank = ranked.indexOf(p)
          return (
            <motion.div
              key={p.id}
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 + rank * 0.15 }}
              className="flex min-w-0 flex-1 flex-col items-center"
            >
              <span className="mb-1 w-full truncate text-sm font-bold">{p.name}</span>
              <span className="text-2xl font-black text-emerald-300">{result.scores[p.id]}</span>
              <div
                className={`glass mt-1 grid w-full place-items-center rounded-t-xl ${heights[Math.min(rank, 2)]} ${
                  rank === 0 ? 'neon-ring bg-emerald-400/20' : ''
                }`}
              >
                <span className="text-3xl font-black text-white/70">{rank + 1}</span>
              </div>
            </motion.div>
          )
        })}
      </div>

      {ranked.length > 3 && (
        <ul className="glass w-full divide-y divide-white/10 rounded-2xl text-left">
          {ranked.slice(3).map((p, i) => (
            <li key={p.id} className="flex justify-between px-4 py-2">
              <span>
                {i + 4}. {p.name}
              </span>
              <b>{result.scores[p.id]}</b>
            </li>
          ))}
        </ul>
      )}

      <div className="flex w-full flex-col gap-3 sm:flex-row">
        <Button className="flex-1" onClick={onReplay}>
          <RotateCcw className="size-4" /> Aynı Ayarlarla Tekrar Oyna
        </Button>
        <Button variant="ghost" className="flex-1" onClick={onLobby}>
          <Home className="size-4" /> Lobiye Dön
        </Button>
      </div>
    </div>
  )
}
