import { useEffect, useState } from 'react'
import { loadConnections } from './data'
import Lobby from './components/Lobby'
import Game, { type GameResult } from './components/Game'
import SoloGame from './components/SoloGame'
import Winner from './components/Winner'
import { newId, type Settings } from './game/engine'

type View = 'lobby' | 'game' | 'winner'

const defaults = (): Settings => ({
  mode: 'party',
  era: 'all',
  soloSeconds: 60,
  players: [
    { id: newId(), name: 'Oyuncu 1' },
    { id: newId(), name: 'Oyuncu 2' },
  ],
  difficulty: 'easy',
  target: 5,
  seconds: 15,
  requireShared: true,
})

export default function App() {
  const [view, setView] = useState<View>('lobby')
  const [settings, setSettings] = useState<Settings>(defaults)
  const [result, setResult] = useState<GameResult | null>(null)
  const [gameKey, setGameKey] = useState(0)
  const [data, setData] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setData('loading')
    loadConnections().then(
      () => setData('ready'),
      () => setData('error'),
    )
  }, [attempt])

  return (
    <div className="stadium-bg relative min-h-screen overflow-x-hidden">
      <div className="pitch-lines pointer-events-none absolute inset-0" />
      <div className="relative">
        {view === 'lobby' && (
          <Lobby
            initial={settings}
            dataStatus={data}
            onRetry={() => setAttempt((a) => a + 1)}
            onStart={(s) => {
              setSettings(s)
              setGameKey((k) => k + 1)
              setView('game')
            }}
          />
        )}
        {view === 'game' && settings.mode === 'solo' && (
          <SoloGame key={gameKey} settings={settings} onExit={() => setView('lobby')} />
        )}
        {view === 'game' && settings.mode === 'party' && (
          <Game
            key={gameKey}
            settings={settings}
            onExit={() => setView('lobby')}
            onFinish={(r) => {
              setResult(r)
              setView('winner')
            }}
          />
        )}
        {view === 'winner' && result && (
          <Winner
            settings={settings}
            result={result}
            onReplay={() => {
              setGameKey((k) => k + 1)
              setView('game')
            }}
            onLobby={() => setView('lobby')}
          />
        )}
        <footer className="px-4 pt-2 pb-6 text-center text-[11px] leading-relaxed text-slate-500">
          BadgeCross 321 bağımsız, ticari olmayan bir hayran projesidir; hiçbir kulüp, lig veya organizasyonla bağlantılı
          değildir. Kulüp adları ve armaları ilgili hak sahiplerine aittir. Oyuncu verileri{' '}
          <a href="https://www.wikidata.org" target="_blank" rel="noreferrer" className="underline">
            Wikidata
          </a>{' '}
          (CC0) kaynaklıdır ve hatalı olabilir.
        </footer>
      </div>
    </div>
  )
}
