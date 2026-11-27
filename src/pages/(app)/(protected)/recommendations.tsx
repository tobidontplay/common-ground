import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from 'deepspace'
import { RefreshCw, Sparkles } from 'lucide-react'
import { Button, EmptyState, Eyebrow, Notice, StatusPill } from '../../../components/common-ground'
import { invokeAction } from '../../../lib/action-client'

interface RecommendationPlan {
  readonly candidateId: string
  readonly label: string
  readonly componentSummary: string
  readonly groupCostCents: number
  readonly estimatedShareCents: number
  readonly groupFitScore: number
  readonly minimumMemberUtility: number
}

interface RecommendationRecord {
  readonly planVersion: string
  readonly status: 'current' | 'stale' | 'no_solution'
  readonly generatedAt: string
}

interface GeneratedRecommendation {
  readonly planVersion: string
  readonly status: 'current' | 'no_solution'
  readonly plans: readonly RecommendationPlan[]
  readonly candidateCount: number
  readonly eligibleCandidateCount: number
  readonly generatedAt: string
}

function dollars(cents: number | undefined): string {
  return typeof cents === 'number' ? '$' + (cents / 100).toFixed(2) : 'Not available'
}

export default function RecommendationsPage() {
  const [params] = useSearchParams()
  const tripId = params.get('tripId') ?? ''
  const query = useQuery<RecommendationRecord>('recommendations', {
    where: tripId ? { tripId } : { tripId: '__missing__' },
    orderBy: 'createdAt',
    orderDir: 'desc',
    limit: 5,
  })
  const [generated, setGenerated] = useState<GeneratedRecommendation | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const latest = generated ?? query.records[0]?.data

  async function generate() {
    if (!tripId) return
    setGenerating(true)
    setError(null)
    try {
      setGenerated(await invokeAction<GeneratedRecommendation>('generateRecommendation', { tripId }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Recommendation could not be generated')
    } finally {
      setGenerating(false)
    }
  }

  const plans = generated?.plans ?? []
  return (
    <div className="cg-app-page">
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 lg:py-14">
        <Link to="/home" className="cg-button cg-button-ghost cg-button-sm">Back to My trips</Link>
        <div className="mt-10 flex flex-col gap-6 border-b border-border pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Eyebrow icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />} tone="indigo">Recommendation room</Eyebrow>
            <h1 className="mt-4 text-4xl font-semibold tracking-[-0.06em]">Meet in the middle.</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">The trusted server reads private constraints and returns safe aggregate plans only. Individual budgets and weights never leave the worker.</p>
          </div>
          <Button onClick={() => void generate()} disabled={!tripId || generating}>
            <RefreshCw className={generating ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} aria-hidden="true" />
            {generating ? 'Generating...' : latest ? 'Recalculate' : 'Generate recommendation'}
          </Button>
        </div>
        <div className="mt-8 space-y-5">
          {!tripId && <EmptyState title="Open a trip room first">Recommendations are scoped to one authorized trip.</EmptyState>}
          {error && <Notice title="Recommendation could not be generated" tone="muted">{error}</Notice>}
          {query.status === 'loading' && !generated && <div className="cg-card-surface text-sm text-muted-foreground" aria-busy="true">Loading the latest safe result...</div>}
          {latest?.status === 'stale' && <Notice title="This result is stale" tone="muted">A private input or curated option changed. Generate a fresh recommendation before opening a decision round.</Notice>}
          {latest?.status === 'no_solution' && <EmptyState title="No feasible plan yet">Every current combination exceeds at least one active member's private limit, or the shortlist is incomplete.</EmptyState>}
          {!generated && !latest && query.status !== 'loading' && tripId && <EmptyState title="Waiting for the group">Generate a result after every active member saves private preferences and the organizer adds one option in each category.</EmptyState>}
          {plans.length > 0 && <section aria-labelledby="plans-heading"><div className="flex items-end justify-between gap-4"><div><p className="cg-label">Safe shared result</p><h2 id="plans-heading" className="mt-2 text-2xl font-semibold tracking-[-0.05em]">Plans the room can discuss</h2></div><StatusPill tone="success">{generated?.eligibleCandidateCount ?? plans.length} feasible</StatusPill></div><div className="mt-5 grid gap-4 lg:grid-cols-3">{plans.map((plan, index) => <article key={plan.candidateId} className={index === 0 ? 'cg-feature-card lg:col-span-2' : 'cg-card-surface'}><div className="flex items-start justify-between gap-4"><StatusPill tone={index === 0 ? 'gold' : 'indigo'}>{index === 0 ? 'Top plan' : 'Alternative ' + index}</StatusPill><span className="cg-mono text-sm text-muted-foreground">{plan.groupFitScore}/100 fit</span></div><h3 className="mt-5 text-xl font-semibold tracking-[-0.04em]">{plan.label}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{plan.componentSummary}</p><dl className="mt-6 grid grid-cols-2 gap-3 border-t border-border pt-5 text-sm"><div><dt className="text-muted-foreground">Group estimate</dt><dd className="cg-mono mt-1 text-foreground">{dollars(plan.groupCostCents)}</dd></div><div><dt className="text-muted-foreground">Estimated share</dt><dd className="cg-mono mt-1 text-foreground">{dollars(plan.estimatedShareCents)}</dd></div></dl><p className="mt-5 text-xs text-muted-foreground">Aggregate score only. No member-level utility or budget is shown.</p></article>)}</div></section>}
        </div>
      </div>
    </div>
  )
}
