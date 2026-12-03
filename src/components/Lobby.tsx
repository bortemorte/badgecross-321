import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Clock, Crown, Plus, Shuffle, Target, Trash2, Trophy, User, Users, Zap } from 'lucide-react'
import type { Tier } from '../types/game'
import { newId, poolSize, type Settings } from '../game/engine'
import { Button, Section } from './ui'

const DIFFS: { id: Tier; title: string; desc: string; icon: string }[] = [
  { id: 'easy', title: 'Kolay', desc: 'Top 5 Lig Elit Takımlar (4.5+ Yıldız)', icon: '🟢' },
  { id: 'medium', title: 'Orta', desc: "Avrupa'nın ilk 10 ligi + Kolay havuzu", icon: '🟡' },
  {
    id: 'hard',
    title: 'Zor',
    desc: 'Dünya Karması: Tüm Avrupa + Brezilya, Arjantin, MLS, Rusya, Suudi Arabistan',
    icon: '🔴',
  },
]

function NumberChoice({
  value,
  presets,
  suffix,
  min,
  max,
  onChange,
  customLabel,
}: {
  value: number
  presets: number[]
  suffix: string
  min: number
  max: number
  onChange: (n: number) => void
  customLabel: string
}) {
  const isCustom = !presets.includes(value)
  const [text, setText] = useState(isCustom ? String(value) : '')
  return (
    <div className="flex flex-wrap items-center gap-2">
      {presets.map((n) => (
        <button
          key={n}
          onClick={() => {
            setText('')
            onChange(n)
          }}
          className={`cursor-pointer rounded-xl px-4 py-2 font-bold transition ${
            value === n && !isCustom
              ? 'bg-emerald-400 text-slate-950 shadow-[0_0_18px_rgba(52,211,153,0.5)]'
              : 'bg-white/5 text-slate-200 hover:bg-white/10'
          }`}
        >
          {n} {suffix}
        </button>
      ))}
      <label
        className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 ${
          isCustom ? 'border-emerald-400 bg-emerald-400/10' : 'border-white/10 bg-white/5'
        }`}
      >
        <span className="text-sm text-slate-400">{customLabel}</span>
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={text}
          placeholder="—"
          onChange={(e) => {
            setText(e.target.value)
            const n = Math.floor(Number(e.target.value))
            if (n >= min && n <= max) onChange(n)
          }}
          className="w-16 bg-transparent text-center font-bold text-white outline-none placeholder:text-slate-600"
        />
      </label>
    </div>
  )
}

export default function Lobby({
  initial,
  onStart,
  dataStatus,
  onRetry,
  theme,
  onToggleTheme,
}: {
  initial: Settings
  onStart: (s: Settings) => void
  dataStatus: 'loading' | 'ready' | 'error'
  onRetry: () => void
  theme: 'dark' | 'light'
  onToggleTheme: () => void
}) {
  const [s, setS] = useState<Settings>(initial)
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((p) => ({ ...p, [k]: v }))
  const solo = s.mode === 'solo'
  const canStart = dataStatus === 'ready' && (solo || s.players.length >= 2)

  const start = () =>
    onStart({
      ...s,
      players: s.players.map((p, i) => ({ ...p, name: p.name.trim() || `Oyuncu ${i + 1}` })),
    })

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8 sm:py-12">
      <motion.header initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <button
          onClick={onToggleTheme}
          title="Temayı değiştir"
          className="mx-auto mb-3 inline-flex cursor-pointer items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-1 text-xs font-bold tracking-widest text-emerald-300 uppercase transition hover:bg-emerald-400/20"
        >
          <Zap className="size-3.5" /> {theme === 'dark' ? 'Gece Maçı' : 'Gündüz Maçı'}
        </button>
        <h1 className="neon-text text-5xl font-black tracking-tight sm:text-6xl">
          BadgeCross <span className="text-link">321</span>
        </h1>
        <p className="mt-2 text-slate-400">İki takımı birbirine bağlayan ortak futbolcuları bul.</p>
      </motion.header>

      <div className="glass grid grid-cols-2 gap-1 rounded-2xl p-1">
        {([
          ['party', 'Çok Oyunculu (Parti Modu)', Users],
          ['solo', 'Solo Mod (Tek Kişilik)', User],
        ] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => set('mode', id)}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition sm:text-base ${
              s.mode === id ? 'bg-emerald-400 text-slate-950 shadow-[0_0_18px_rgba(52,211,153,0.5)]' : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Icon className="size-4 shrink-0" /> {label}
          </button>
        ))}
      </div>

      {!solo && <Section title="Oyuncular" hint="En az 2 oyuncu gerekli.">
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {s.players.map((p, i) => (
              <motion.li
                key={p.id}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="flex items-center gap-2"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-400/15 text-sm font-black text-emerald-300">
                  {i + 1}
                </span>
                <input
                  value={p.name}
                  maxLength={20}
                  placeholder={`Oyuncu ${i + 1}`}
                  aria-label={`Oyuncu ${i + 1} adı`}
                  onChange={(e) =>
                    set(
                      'players',
                      s.players.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)),
                    )
                  }
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder:text-slate-500"
                />
                <button
                  aria-label="Oyuncuyu çıkar"
                  disabled={s.players.length <= 2}
                  onClick={() =>
                    set(
                      'players',
                      s.players.filter((x) => x.id !== p.id),
                    )
                  }
                  className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <Trash2 className="size-4" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <Button
          variant="ghost"
          className="mt-3 w-full sm:w-auto"
          disabled={s.players.length >= 8}
          onClick={() => set('players', [...s.players, { id: newId(), name: '' }])}
        >
          <Plus className="size-4" /> Oyuncu Ekle
        </Button>
      </Section>}

      <Section title="Dönem Filtresi" hint="Ortak oyuncu havuzuna hangi dönemin dahil edileceği.">
        <div className="grid gap-3 sm:grid-cols-2">
          {([
            ['all', 'Tüm Tarih (Klasik)', 'Veritabanındaki tüm yıllardan ortak oyuncular.'],
            ['modern', 'Modern Dönem (1990 Sonrası)', 'İki kulüpten en az birinde 1990 ve sonrasında oynamış oyuncular.'],
          ] as const).map(([id, title, desc]) => (
            <button
              key={id}
              onClick={() => set('era', id)}
              className={`cursor-pointer rounded-2xl border p-4 text-left transition ${
                s.era === id ? 'neon-ring border-emerald-400 bg-emerald-400/10' : 'border-white/10 bg-white/5 hover:bg-white/10'
              }`}
            >
              <div className="font-black">{title}</div>
              <p className="mt-1 text-sm text-slate-300">{desc}</p>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Zorluk Seviyesi">
        <div className="grid gap-3 sm:grid-cols-3">
          {DIFFS.map((d) => {
            const on = s.difficulty === d.id
            return (
              <motion.button
                key={d.id}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => set('difficulty', d.id)}
                className={`cursor-pointer rounded-2xl border p-4 text-left transition ${
                  on
                    ? 'neon-ring border-emerald-400 bg-emerald-400/10'
                    : 'border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl font-black">
                    {d.icon} {d.title}
                  </span>
                  <span className="text-xs text-slate-400">{poolSize(d.id)} takım</span>
                </div>
                <p className="mt-2 text-sm text-slate-300">{d.desc}</p>
              </motion.button>
            )
          })}
        </div>
      </Section>

      {solo && (
        <Section title="Tur süresi" hint="Her takım çifti için süre. Süresiz seçersen Pes Et'e basana kadar devam eder.">
          <div className="flex flex-wrap gap-2">
            {[30, 45, 60, 90, 0].map((n) => (
              <button
                key={n}
                onClick={() => set('soloSeconds', n)}
                className={`cursor-pointer rounded-xl px-4 py-2 font-bold transition ${
                  s.soloSeconds === n ? 'bg-emerald-400 text-slate-950 shadow-[0_0_18px_rgba(52,211,153,0.5)]' : 'bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                {n === 0 ? 'Süresiz' : `${n} sn`}
              </button>
            ))}
          </div>
        </Section>
      )}

      {!solo && <><Section title="Kaç olan kazansın?" hint="Hedef skora ilk ulaşan kazanır.">
        <div className="mb-2 flex items-center gap-2 text-emerald-300">
          <Target className="size-4" />
        </div>
        <NumberChoice
          value={s.target}
          presets={[3, 5, 7, 10]}
          suffix="puan"
          min={1}
          max={99}
          customLabel="Özel"
          onChange={(n) => set('target', n)}
        />
      </Section>

      <Section title="Tahmin süresi" hint="Takımlar açıldığında geri sayım başlar.">
        <div className="mb-2 flex items-center gap-2 text-emerald-300">
          <Clock className="size-4" />
        </div>
        <NumberChoice
          value={s.seconds}
          presets={[10, 15, 20, 30]}
          suffix="sn"
          min={3}
          max={300}
          customLabel="Özel sn"
          onChange={(n) => set('seconds', n)}
        />
      </Section>

      <Section title="Eşleşme Kuralı">
        <button
          role="switch"
          aria-checked={!s.requireShared}
          onClick={() => set('requireShared', !s.requireShared)}
          className="flex w-full cursor-pointer items-start gap-4 text-left"
        >
          <span
            className={`relative mt-1 h-7 w-12 shrink-0 rounded-full transition ${
              s.requireShared ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          >
            <motion.span
              layout
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className={`absolute top-1 size-5 rounded-full bg-slate-950 ${s.requireShared ? 'left-1' : 'right-1'}`}
            />
          </span>
          <span>
            {s.requireShared ? (
              <>
                <b className="flex items-center gap-1.5 text-emerald-300">
                  <Users className="size-4" /> Mod A (Varsayılan)
                </b>
                <span className="text-sm text-slate-300">
                  Sadece ortak oyuncusu olan takımlar gelsin (eşleşme garantili).
                </span>
              </>
            ) : (
              <>
                <b className="flex items-center gap-1.5 text-amber-300">
                  <Shuffle className="size-4" /> Mod B (Ekstra Zorluk)
                </b>
                <span className="text-sm text-slate-300">
                  Ortak oyuncusu olmasa bile rastgele takımlar gelsin. Ortak oyuncu yoksa tur sonunda yalnızca
                  beraberlik seçilebilir, kimse puan alamaz.
                </span>
              </>
            )}
          </span>
        </button>
      </Section></>}

      <Button className="w-full py-4 text-lg" disabled={!canStart} onClick={start}>
        <Trophy className="size-5" /> {dataStatus === 'loading' ? 'Veri yükleniyor…' : 'Maçı Başlat'}
      </Button>
      {dataStatus === 'error' && (
        <p role="alert" className="text-center text-sm text-rose-300">
          Oyuncu verisi yüklenemedi.{' '}
          <button onClick={onRetry} className="cursor-pointer font-bold underline">
            Tekrar dene
          </button>
        </p>
      )}
      <p className="flex items-center justify-center gap-1 text-center text-xs text-slate-500">
        <Crown className="size-3" /> {s.era === 'modern' ? '1990 sonrası · ' : ''}{solo ? `Solo · ${s.soloSeconds ? s.soloSeconds + ' sn' : 'süresiz'}` : `${s.players.length} oyuncu · hedef ${s.target} · ${s.seconds} sn`}
      </p>
    </div>
  )
}
