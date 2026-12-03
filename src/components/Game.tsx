import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Check, Flag, Handshake, Play, Swords, Volume2, VolumeX } from 'lucide-react'
import { getSharedPlayers } from '../data'
import { buildPairQueue, findWinners, topScorers, type Pair, type Settings } from '../game/engine'
import { isMuted, setMuted, sfx } from '../game/sound'
import TeamLogo from './TeamLogo'
import { Button } from './ui'

type Phase = 'idle' | 'countdown' | 'guessing' | 'judging'

export interface GameResult {
  scores: Record<string, number>
  winners: string[]
  exhausted: boolean
}

function TeamCard({ team, side, big = true }: { team: Pair[number]; side: 'l' | 'r'; big?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: side === 'l' ? -80 : 80, scale: 0.8 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 20 }}
      className="glass flex flex-1 flex-col items-center gap-3 rounded-3xl p-4 text-center sm:p-6"
    >
      <TeamLogo team={team} size={big ? 112 : 64} />
      <div>
        <div className={`${big ? 'text-xl sm:text-2xl' : 'text-base'} leading-tight font-black`}>{team.name}</div>
        <div className="mt-1 text-sm text-slate-400">
          {team.country} · {team.league}
        </div>
      </div>
    </motion.div>
  )
}

export default function Game({
  settings,
  onFinish,
  onExit,
}: {
  settings: Settings
  onFinish: (r: GameResult) => void
  onExit: () => void
}) {
  const { players, target, seconds } = settings
  const queue = useRef<Pair[]>([])
  const [phase, setPhase] = useState<Phase>('idle')
  const [pair, setPair] = useState<Pair | null>(null)
  const [round, setRound] = useState(0)
  const [count, setCount] = useState(3)
  const [remaining, setRemaining] = useState(seconds * 1000)
  const [scores, setScores] = useState<Record<string, number>>(() =>
    Object.fromEntries(players.map((p) => [p.id, 0])),
  )
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [err, setErr] = useState(false)
  const [muted, setMute] = useState(isMuted())

  useEffect(() => {
    queue.current = buildPairQueue(settings)
  }, [settings])

  const shared = useMemo(() => (pair ? getSharedPlayers(pair[0].id, pair[1].id, settings.era) : []), [pair, settings.era])
  const overtime = Object.values(scores).some((v) => v >= target)

  const finish = useCallback(
    (sc: Record<string, number>, winners: string[], exhausted: boolean) =>
      onFinish({ scores: sc, winners, exhausted }),
    [onFinish],
  )

  const drawPair = (sc: Record<string, number> = scores) => {
    const next = queue.current.pop()
    if (!next) {
      finish(sc, topScorers(sc), true)
      return
    }
    setErr(false)
    setPair(next)
    setRound((r) => r + 1)
    setSelected(new Set())
    setCount(3)
    setRemaining(seconds * 1000)
    setPhase('countdown')
  }

  // 3-2-1 countdown
  useEffect(() => {
    if (phase !== 'countdown') return
    sfx.count()
    const t = setTimeout(() => {
      if (count > 1) setCount(count - 1)
      else {
        sfx.go()
        setPhase('guessing')
      }
    }, 900)
    return () => clearTimeout(t)
  }, [phase, count])

  // guessing timer
  useEffect(() => {
    if (phase !== 'guessing') return
    const end = performance.now() + seconds * 1000
    let raf = 0
    let lastSec = Math.ceil(seconds)
    const loop = () => {
      const left = Math.max(0, end - performance.now())
      setRemaining(left)
      const sec = Math.ceil(left / 1000)
      if (sec !== lastSec) {
        lastSec = sec
        if (sec <= 3 && sec > 0) sfx.tick()
      }
      if (left <= 0) {
        sfx.end()
        setPhase('judging')
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase, seconds])

  const toggle = (id: string) => {
    setErr(false)
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  const confirm = (ids: string[]) => {
    // No shared players exist: nobody can be credited, only the 0-point option passes.
    if (shared.length === 0 && ids.length > 0) {
      setErr(true)
      return
    }
    const next = { ...scores }
    ids.forEach((id) => (next[id] += 1))
    if (ids.length) sfx.point()
    setScores(next)
    const w = findWinners(next, target)
    if (w.length) finish(next, w, false)
    else drawPair(next)
  }

  const frac = remaining / (seconds * 1000)
  const danger = remaining <= 3000
  const barColor = frac > 0.5 ? 'bg-emerald-400' : frac > 0.25 ? 'bg-amber-400' : 'bg-rose-500'
  const leaderMax = Math.max(...Object.values(scores))

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-4 px-3 py-4 sm:px-6 sm:py-6">
      {/* top bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onExit}
          className="glass flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
        >
          <ArrowLeft className="size-4" /> Lobi
        </button>
        <div className="text-center">
          <div className="text-xs tracking-widest text-slate-400 uppercase">
            {overtime ? 'Uzatma Turu' : `Tur ${Math.max(round, 1)}`}
          </div>
          <div className="text-sm font-bold text-emerald-300">Hedef: {target} puan</div>
        </div>
        <button
          aria-label="Ses"
          onClick={() => {
            setMuted(!muted)
            setMute(!muted)
          }}
          className="glass grid size-10 cursor-pointer place-items-center rounded-xl text-slate-300 hover:bg-white/10"
        >
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </button>
      </div>

      {/* scoreboard */}
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${players.length > 4 ? 130 : 160}px, 1fr))` }}>
        {players.map((p) => {
          const sc = scores[p.id]
          const left = Math.max(0, target - sc)
          const lead = sc === leaderMax && sc > 0
          return (
            <div
              key={p.id}
              className={`glass relative overflow-hidden rounded-2xl p-3 ${lead ? 'neon-ring' : ''}`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-bold">{p.name}</span>
                <AnimatePresence mode="popLayout">
                  <motion.span
                    key={sc}
                    initial={{ y: -14, opacity: 0, scale: 1.4 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    className="text-3xl font-black text-emerald-300 tabular-nums"
                  >
                    {sc}
                  </motion.span>
                </AnimatePresence>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-300"
                  animate={{ width: `${Math.min(100, (sc / target) * 100)}%` }}
                />
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {left > 0 ? `Hedefe ${left} kaldı` : 'Hedefte!'}
              </div>
            </div>
          )
        })}
      </div>

      {/* arena */}
      <div className="relative flex flex-1 flex-col items-center justify-center gap-5 py-4">
        {phase === 'idle' && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
            <Swords className="mx-auto mb-4 size-16 text-emerald-300/70" />
            <p className="mb-6 text-slate-300">Hazır mısınız? Takımlar belirlenince {seconds} saniyeniz olacak.</p>
            <Button className="px-8 py-4 text-lg" onClick={() => drawPair()}>
              <Play className="size-5" /> Takımları Belirle
            </Button>
          </motion.div>
        )}

        {phase === 'countdown' && (
          <div className="grid h-72 place-items-center">
            <AnimatePresence mode="popLayout">
              <motion.div
                key={count}
                initial={{ scale: 3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.3, opacity: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="neon-text text-[10rem] leading-none font-black text-emerald-300 sm:text-[14rem]"
              >
                {count}
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        {pair && (phase === 'guessing' || phase === 'judging') && (
          <>
            <div className="flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <TeamCard team={pair[0]} side="l" />
              <div className="self-center text-2xl font-black text-link">VS</div>
              <TeamCard team={pair[1]} side="r" />
            </div>
            <div className="w-full max-w-2xl">
              <div className="mb-1 flex items-end justify-between">
                <span className="text-sm text-slate-400">Ortak oyuncuları bul!</span>
                <motion.span
                  animate={danger && phase === 'guessing' ? { scale: [1, 1.2, 1] } : {}}
                  transition={{ repeat: Infinity, duration: 0.5 }}
                  className={`text-4xl font-black tabular-nums ${danger ? 'text-rose-400' : 'text-white'}`}
                >
                  {(remaining / 1000).toFixed(1)}
                  <span className="text-lg"> sn</span>
                </motion.span>
              </div>
              <div className="h-4 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-colors ${barColor} ${danger ? 'animate-pulse' : ''}`}
                  style={{ width: `${frac * 100}%`, boxShadow: '0 0 16px currentColor' }}
                />
              </div>
              {phase === 'guessing' && (
                <Button variant="amber" className="mt-4 w-full" onClick={() => setPhase('judging')}>
                  <Flag className="size-4" /> Süreyi Bitir / Cevapla
                </Button>
              )}
            </div>
          </>
        )}

      </div>

      {/* result modal */}
      <AnimatePresence>
        {phase === 'judging' && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/80 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ scale: 0.85, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl p-5 sm:p-6"
            >
              <div className="mb-4 flex items-center justify-center gap-3 text-sm text-slate-300">
                {pair && <span className="truncate font-bold">{pair[0].shortName} ↔ {pair[1].shortName}</span>}
              </div>
              <h3 className="mb-2 font-extrabold">
                Ortak Oyuncular{' '}
                <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-xs text-emerald-300">{shared.length}</span>
              </h3>
              {shared.length === 0 ? (
                <p className="mb-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-center font-bold text-amber-200">
                  Bu iki takımda ortak oynamış futbolcu bulunmuyor!
                </p>
              ) : (
                <ul className="mb-4 max-h-64 divide-y divide-white/10 overflow-y-auto rounded-xl bg-white/5 px-3">
                  {shared.map((sp) => (
                    <li key={sp.playerName} className="py-2">
                      <div className="font-bold">{sp.playerName}</div>
                      <div className="grid gap-x-4 text-xs text-slate-300 sm:grid-cols-2">
                        <span><span className="text-slate-500">{pair![0].shortName}:</span> {sp.team1Years}</span>
                        <span><span className="text-slate-500">{pair![1].shortName}:</span> {sp.team2Years}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <h3 className="text-center text-xl font-black">Bu turu kim(ler) bildi?</h3>
              <p className="mt-1 mb-3 text-center text-sm text-slate-400">
                Listeyi kontrol edin; doğru bilenleri seçin, her birine +1 puan.
              </p>
              <div className="space-y-2">
                {players.map((p) => {
                  const on = selected.has(p.id)
                  return (
                    <button
                      key={p.id}
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => toggle(p.id)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-left font-bold transition ${
                        on
                          ? 'neon-ring border-emerald-400 bg-emerald-400/15 text-emerald-200'
                          : 'border-white/10 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      {p.name}
                      <span
                        className={`grid size-6 place-items-center rounded-md border ${
                          on ? 'border-emerald-300 bg-emerald-400 text-slate-950' : 'border-white/30'
                        }`}
                      >
                        {on && <Check className="size-4" />}
                      </span>
                    </button>
                  )
                })}
              </div>
              {err && (
                <motion.p
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  role="alert"
                  className="mt-3 rounded-xl border border-rose-400/50 bg-rose-500/15 p-3 text-center text-sm font-bold text-rose-200"
                >
                  Bu iki takımda ortak oynamış hiçbir futbolcu yok, kimse doğru bilmiş sayılamaz!
                </motion.p>
              )}
              <Button className="mt-4 w-full" disabled={selected.size === 0} onClick={() => confirm([...selected])}>
                <Check className="size-4" /> Onayla (+1 puan)
              </Button>
              <Button variant="ghost" className="mt-2 w-full border-amber-300/40 text-amber-200" onClick={() => confirm([])}>
                <Handshake className="size-4" /> Beraberlik / Kimse Bilemedi (0 Puan)
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
