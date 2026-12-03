import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { motion } from 'framer-motion'

export function Button({
  variant = 'primary',
  className = '',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'amber' }) {
  const styles = {
    primary:
      'bg-emerald-400 text-slate-950 hover:bg-emerald-300 shadow-[0_0_24px_rgba(52,211,153,0.45)]',
    amber: 'bg-amber-300 text-slate-950 hover:bg-amber-200 shadow-[0_0_24px_rgba(252,211,77,0.4)]',
    ghost: 'glass text-white hover:bg-white/10',
    danger: 'bg-rose-500/90 text-white hover:bg-rose-400',
  }[variant]
  return (
    <button
      {...p}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 font-bold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${styles} ${className}`}
    />
  )
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-4 sm:p-6"
    >
      <h2 className="text-lg font-extrabold tracking-tight text-white">{title}</h2>
      {hint && <p className="mt-0.5 mb-4 text-sm text-slate-400">{hint}</p>}
      {!hint && <div className="mb-3" />}
      {children}
    </motion.section>
  )
}
