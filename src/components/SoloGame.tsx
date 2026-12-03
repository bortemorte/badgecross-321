import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Check, Flag, Play, Send, Volume2, VolumeX, X } from 'lucide-react'
import { getSharedPlayers } from '../data'
import { buildPairQueue, type Pair, type Settings } from '../game/engine'
import { matchPlayer } from '../game/fuzzy'
import { isMuted, setMuted, sfx } from '../game/sound'
import TeamLogo from './TeamLogo'
import { Button } from './ui'

type Phase = 'idle' | 'countdown' | 'playing' | 'reveal'
type Msg = { kind: 'ok' | 'warn' | 'bad'; text: string } | null

export default function SoloGame({ settings, onExit }: { settings: Settings; onExit: () => void }) {
  const limit = settings.soloSeconds
  const queue = useRef<Pair[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [pair, setPair] = useState<Pair | null>(null)
  const [count, setCount] = useState(3)
  const [remaining, setRemaining] = useState(limit * 1000)
  const [found, setFound] = useState<number[]>([])
  const [text, setText] = useState('')
  const [msg, setMsg] = useState<Msg>(null)
  const [stats, setStats] = useState({ pairs: 0, found: 0, total: 0 })
  const [exhausted, setExhausted] = useState(false)
  const [muted, setMute] = useState(isMuted())
  const recorded = useRef(false)

  useEffect(() => {
    queue.current = buildPairQueue(settings)
  }, [settings])

  const shared = useMemo(() => (pair ? getSharedPlayers(pair[0].id, pair[1].id, settings.era) : []), [pair, settings.era])

  const drawPair = () => {
    const next = queue.current.pop()
    if (!next) {
      setExhausted(true)
      setPhase('idle')
      return
    }
    recorded.current = false
    setPair(next)
    setFound([])
    setText('')
    setMsg(null)
    setCount(3)
    setRemaining(limit * 1000)
    setPhase('countdown')
  }

  const reveal = () => {
    if (!recorded.current) {
      recorded.current = true
      setStats((s) => ({ pairs: s.pairs + 1, found: s.found + found.length, total: s.total + shared.length }))
    }
    setPhase('reveal')
  }

  useEffect(() => {
    if (phase !== 'countdown') return
    sfx.count()
    const t = setTimeout(() => {
      if (count > 1) setCount(count - 1)
      else {
        sfx.go()
        setPhase('playing')
      }
    }, 900)
    return () => clearTimeout(t)
  }, [phase, count])

  useEffect(() => {
    if (phase === 'playing') inputRef.current?.focus()
  }, [phase])

  // timer (skipped when unlimited)
  const foundRef = useRef(found)
  foundRef.current = found
  useEffect(() => {
    if (phase !== 'playing' || limit === 0) return
    const end = performance.now() + limit * 1000
    let raf = 0
    let lastSec = limit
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
        document.getElementById('solo-reveal')?.click()
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase, limit])

  // all found -> reveal
  useEffect(() => {
    if (phase === 'playing' && shared.length > 0 && found.length === shared.length) {
      sfx.win()
      const t = setTimeout(reveal, 700)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found, phase])

  const submit = () => {
    if (!text.trim()) return
    const i = matchPlayer(text, shared)
    if (i < 0) {
      setMsg({ kind: 'bad', text: 'Eşleşme bulunamadı, tekrar dene.' })
    } else if (found.includes(i)) {
      setMsg({ kind: 'warn', text: 'Bu oyuncuyu zaten buldun!' })
    } else {
      setFound((f) => [...f, i])
      setMsg({ kind: 'ok', text: `Doğru: ${shared[i].playerName}` })
      sfx.point()
    }
    setText('')
    inputRef.current?.focus()
  }

  const frac = limit ? remaining / (limit * 1000) : 1
  const danger = limit > 0 && remaining <= 3000
  const barColor = frac > 0.5 ? 'bg-emerald-400' : frac > 0.25 ? 'bg-amber-400' : 'bg-rose-500'

  const Card = ({ i }: { i: number }) => {
    const sp = shared[i]
    const hit = found.includes(i)
    return (
      <motion.li
        layout
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`rounded-xl border p-3 ${
          hit ? 'border-emerald-400/60 bg-emerald-400/15' : 'border-rose-400/30 bg-rose-500/10'
        }`}
      >
        <div className={`flex items-center gap-2 font-bold ${hit ? 'text-emerald-200' : 'text-rose-200'}`}>
          {hit ? <Check className="size-4" /> : <X className="size-4" />}
          {sp.playerName}
        </div>
        <div className="mt-1 text-xs text-slate-300">
          <div><span className="text-slate-500">{pair![0].shortName}:</span> {sp.team1Years}</div>
          <div><span className="text-slate-500">{pair![1].shortName}:</span> {sp.team2Years}</div>
        </div>
      </motion.li>
    )
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-4 px-3 py-4 sm:px-6 sm:py-6">
      <div className="flex items-center justify-between">
        <button onClick={onExit} className="glass flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-sm text-slate-300 hover:bg-white/10">
          <ArrowLeft className="size-4" /> Lobi
        </button>
        <div className="text-center">
          <div className="text-xs tracking-widest text-slate-400 uppercase">Solo Mod</div>
          <div className="text-sm font-bold text-emerald-300">
            Toplam: {stats.found} / {stats.total} · {stats.pairs} çift
          </div>
        </div>
        <button
          aria-label="Ses"
          onClick={() => { setMuted(!muted); setMute(!muted) }}
          className="glass grid size-10 cursor-pointer place-items-center rounded-xl text-slate-300 hover:bg-white/10"
        >
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-5 py-2">
        {phase === 'idle' && (
          <div className="text-center">
            <p className="mb-6 text-slate-300">
              {exhausted ? 'Tüm takım çiftleri bitti! Lobiye dönüp yeni oyun kurabilirsin.' : 'Hazır mısın? Ortak oyuncuları yazarak bul.'}
            </p>
            {exhausted ? (
              <Button className="px-8 py-4 text-lg" onClick={onExit}>Lobiye Dön</Button>
            ) : (
              <Button className="px-8 py-4 text-lg" onClick={drawPair}>
                <Play className="size-5" /> Takımları Belirle
              </Button>
            )}
          </div>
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

        {pair && (phase === 'playing' || phase === 'reveal') && (
          <>
            <div className="flex w-full items-stretch gap-2 sm:gap-3">
              {pair.map((t, k) => (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, x: k ? 60 : -60 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="glass flex flex-1 flex-col items-center gap-2 rounded-3xl p-3 text-center sm:p-5"
                >
                  <TeamLogo team={t} size={80} />
                  <div className="font-black leading-tight">{t.name}</div>
                  <div className="text-xs text-slate-400">{t.country} · {t.league}</div>
                </motion.div>
              ))}
            </div>

            <div className="glass w-full rounded-2xl p-3 text-center sm:p-4">
              <div className="text-lg font-black sm:text-xl">
                Bu iki takımda ortak oynamış toplam <span className="text-link">{shared.length}</span> futbolcu var!
              </div>
              <div className="mt-1 font-bold text-emerald-300">
                Bulunan: {found.length} / {shared.length}
              </div>
              {phase === 'playing' && limit > 0 && (
                <div className="mt-3">
                  <div className={`mb-1 text-right text-2xl font-black tabular-nums ${danger ? 'text-rose-400' : ''}`}>
                    {(remaining / 1000).toFixed(1)} sn
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-white/10">
                    <div className={`h-full rounded-full ${barColor} ${danger ? 'animate-pulse' : ''}`} style={{ width: `${frac * 100}%` }} />
                  </div>
                </div>
              )}
            </div>

            {phase === 'playing' && (
              <form
                className="flex w-full gap-2"
                onSubmit={(e) => { e.preventDefault(); submit() }}
              >
                <input
                  ref={inputRef}
                  autoFocus
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Futbolcu adı yaz ve Enter'a bas…"
                  className="min-w-0 flex-1 rounded-xl border border-emerald-400/40 bg-white/5 px-4 py-3 text-lg text-white placeholder:text-slate-500"
                />
                <Button type="submit"><Send className="size-4" /></Button>
              </form>
            )}

            <div className="h-6 text-center text-sm font-bold" aria-live="polite">
              <AnimatePresence mode="wait">
                {msg && phase === 'playing' && (
                  <motion.span
                    key={msg.text + found.length}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={msg.kind === 'ok' ? 'text-emerald-300' : msg.kind === 'warn' ? 'text-amber-300' : 'text-rose-300'}
                  >
                    {msg.text}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            <ul className="grid w-full gap-2 sm:grid-cols-2">
              {phase === 'playing'
                ? found.map((i) => <Card key={i} i={i} />)
                : shared.map((_, i) => i).sort((a, b) => Number(found.includes(b)) - Number(found.includes(a)) || a - b).map((i) => <Card key={i} i={i} />)}
            </ul>

            {phase === 'playing' && (
              <Button id="solo-reveal" variant="amber" className="w-full" onClick={reveal}>
                <Flag className="size-4" /> Pes Et / Cevapları Gör
              </Button>
            )}

            {phase === 'reveal' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full space-y-3 text-center">
                <p className="text-xl font-black">
                  Tur skoru: <span className="text-emerald-300">{found.length}/{shared.length}</span> bulundu
                </p>
                <Button className="w-full py-4 text-lg" onClick={drawPair}>Sonraki Çift</Button>
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
