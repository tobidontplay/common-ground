import type { ButtonHTMLAttributes, ReactNode } from 'react'
import {
  ArrowUpRight,
  Check,
  CircleCheck,
  CircleDot,
  Clock3,
  Compass,
  LockKeyhole,
  Sparkles,
} from 'lucide-react'
import { cn } from '../../lib/utils'

type Tone = 'gold' | 'indigo' | 'success' | 'muted'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3 text-foreground">
      <span className="cg-mark" aria-hidden="true">
        <span className="cg-mark-dot" />
        <span className="cg-mark-orbit" />
      </span>
      <span className={cn('font-semibold tracking-[-0.045em]', compact ? 'text-sm' : 'text-base')}>
        Common <span className="text-primary">Ground</span>
      </span>
    </span>
  )
}

export function Button({ className, variant = 'primary', size = 'md', ...props }: ButtonProps) {
  return <button className={cn('cg-button', `cg-button-${variant}`, `cg-button-${size}`, className)} {...props} />
}

export function Eyebrow({ children, icon, tone = 'gold' }: { children: ReactNode; icon?: ReactNode; tone?: 'gold' | 'success' | 'indigo' }) {
  const toneClass = { gold: 'text-primary', success: 'text-success', indigo: 'text-info' }[tone]
  return <p className={cn('inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em]', toneClass)}>{icon ?? <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}{children}</p>
}

export function StatusPill({ children, tone = 'gold', icon }: { children: ReactNode; tone?: Tone; icon?: ReactNode }) {
  return <span className={cn('cg-status', `cg-status-${tone}`)}>{icon}{children}</span>
}

export function Metric({ label, value, detail, tone = 'gold' }: { label: string; value: string; detail: string; tone?: 'gold' | 'success' | 'indigo' }) {
  return <div className="cg-metric"><p className="cg-label">{label}</p><p className={cn('cg-mono mt-3 text-xl', tone === 'success' && 'text-success', tone === 'indigo' && 'text-info', tone === 'gold' && 'text-primary')}>{value}</p><p className="mt-1 text-[13px] text-muted-foreground">{detail}</p></div>
}

export function AvatarStack({ members, label, size = 'md' }: { members: ReadonlyArray<{ name: string; initials: string; tone: string }>; label: string; size?: 'sm' | 'md' }) {
  return <div className="flex items-center" aria-label={label}>{members.map((member, index) => <span key={member.name} title={member.name} className={cn('cg-avatar border-2 border-card text-[11px] font-semibold', size === 'sm' ? 'h-7 w-7' : 'h-9 w-9', index > 0 && '-ml-2', member.tone)}>{member.initials}</span>)}</div>
}

export function Notice({ title, children, tone = 'success', icon }: { title: string; children: ReactNode; tone?: 'success' | 'indigo' | 'muted'; icon?: ReactNode }) {
  return <aside className={cn('cg-notice', `cg-notice-${tone}`)} role="note"><div className="mt-0.5 shrink-0">{icon ?? <LockKeyhole className="h-4 w-4" aria-hidden="true" />}</div><div><p className="font-medium text-foreground">{title}</p><p className="mt-1 text-sm leading-6 text-muted-foreground">{children}</p></div></aside>
}

export function ProgressRail({ current, labels }: { current: number; labels: ReadonlyArray<string> }) {
  return <ol className="cg-progress" aria-label="Fictional trip progress">{labels.map((label, index) => { const complete = index < current; const active = index === current; return <li key={label} className={cn('cg-progress-item', complete && 'is-complete', active && 'is-active')}><span className="cg-progress-dot" aria-hidden="true">{complete ? <Check className="h-3 w-3" /> : index + 1}</span><span>{label}</span></li> })}</ol>
}

export function PlanPreview({ label, detail, share, score, selected, onSelect }: { label: string; detail: string; share: string; score: string; selected: boolean; onSelect: () => void }) {
  return <button type="button" aria-pressed={selected} onClick={onSelect} className={cn('cg-plan-preview text-left', selected && 'is-selected')}><span className="flex items-start justify-between gap-4"><span><span className="block text-base font-semibold text-foreground">{label}</span><span className="mt-1 block text-sm leading-6 text-muted-foreground">{detail}</span></span><span className="cg-mono text-lg text-primary">{score}</span></span><span className="mt-5 flex items-end justify-between gap-4 border-t border-border pt-4"><span><span className="block text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Estimated share</span><span className="cg-mono mt-1 block text-base text-foreground">{share}<span className="ml-1 text-[13px] text-muted-foreground">/ person</span></span></span><ArrowUpRight className="h-4 w-4 text-primary" aria-hidden="true" /></span></button>
}

export function DemoSignal({ label, value, icon }: { label: string; value: string; icon: ReactNode }) {
  return <div className="flex items-center gap-3 rounded-xl border border-border bg-background/50 px-3 py-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">{icon}</span><span className="min-w-0"><span className="block text-[11px] uppercase tracking-[0.15em] text-muted-foreground">{label}</span><span className="mt-1 block truncate text-sm font-medium text-foreground">{value}</span></span></div>
}

export function ReadinessRow({ name, status, tone = 'success' }: { name: string; status: string; tone?: Tone }) {
  return <div className="flex items-center justify-between gap-4 border-b border-border/70 py-3 last:border-b-0"><span className="flex min-w-0 items-center gap-3"><CircleDot className={cn('h-3.5 w-3.5 shrink-0', tone === 'success' ? 'text-success' : 'text-muted-foreground')} aria-hidden="true" /><span className="truncate text-sm text-foreground">{name}</span></span><span className={cn('text-[13px]', tone === 'success' ? 'text-success' : 'text-muted-foreground')}>{status}</span></div>
}

export function DetailLine({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return <div className="flex items-center justify-between gap-4 py-2"><span className="flex items-center gap-2 text-sm text-muted-foreground">{icon}{label}</span><span className="text-sm font-medium text-foreground">{value}</span></div>
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-border bg-card/40 p-6 text-center"><Compass className="mx-auto h-5 w-5 text-primary" aria-hidden="true" /><h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{children}</p></div>
}

export function ActionHint({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center gap-2 text-[13px] font-medium text-primary"><CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />{children}</span>
}

export function StatusMeta({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center gap-2 text-[13px] text-muted-foreground"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" />{children}</span>
}
