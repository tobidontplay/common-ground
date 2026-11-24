import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronRight, Compass, HeartHandshake, LockKeyhole, MapPin, Sparkles, Users } from 'lucide-react'
import { Seo } from '../components/Seo'
import { seo } from '../seo'
import { AvatarStack, Button, DemoSignal, Eyebrow, Metric, Notice, PlanPreview, ProgressRail, StatusPill, BrandMark } from '../components/common-ground'
import { optimizeTrip } from '../domain/optimizer'
import type { ComponentCatalog, PrivateUserConstraints, TripId } from '../domain/trips'

const demoMembers = [
  { name: 'Maya', initials: 'M', tone: 'bg-primary text-primary-foreground' },
  { name: 'Andre', initials: 'A', tone: 'bg-info text-info-foreground' },
  { name: 'Priya', initials: 'P', tone: 'bg-success text-success-foreground' },
  { name: 'Jonah', initials: 'J', tone: 'bg-[#d9b8a9] text-[#241711]' },
] as const

const demoTripId = 'demo-miami' as TripId
const demoCatalog = {
  accommodations: [
    { id: 'stay-little-havana', tripId: demoTripId, kind: 'accommodation', title: 'Little Havana stay', description: 'Fictional curated stay', groupCostCents: 120000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 8, convenience: 7, experience: 9 } },
    { id: 'stay-design-district', tripId: demoTripId, kind: 'accommodation', title: 'Design District loft', description: 'Fictional curated stay', groupCostCents: 132000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 9, convenience: 8, experience: 8 } },
  ],
  transports: [
    { id: 'ride-shared', tripId: demoTripId, kind: 'transport', title: 'Shared airport transfer', description: 'Fictional curated transport', groupCostCents: 36000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 7, convenience: 9, experience: 6 } },
  ],
  activities: [
    { id: 'activity-sail', tripId: demoTripId, kind: 'activity', title: 'Sunset sail', description: 'Fictional curated activity', groupCostCents: 48000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 6, convenience: 8, experience: 10 } },
    { id: 'activity-table', tripId: demoTripId, kind: 'activity', title: 'Local table', description: 'Fictional curated activity', groupCostCents: 18000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 8, convenience: 7, experience: 9 } },
    { id: 'activity-key-biscayne', tripId: demoTripId, kind: 'activity', title: 'Key Biscayne morning', description: 'Fictional curated activity', groupCostCents: 32000, inclusivePriceDescription: 'Estimated group price', attributes: { comfort: 7, convenience: 6, experience: 9 } },
  ],
} as unknown as ComponentCatalog

const demoPrivateConstraints = [
  { tripId: demoTripId, userId: 'demo-maya', maxBudgetCents: 70000, weights: { comfort: 40, convenience: 30, experience: 30 }, updatedAt: '2026-01-01T00:00:00Z' },
  { tripId: demoTripId, userId: 'demo-andre', maxBudgetCents: 80000, weights: { comfort: 25, convenience: 45, experience: 30 }, updatedAt: '2026-01-01T00:00:00Z' },
  { tripId: demoTripId, userId: 'demo-priya', maxBudgetCents: 76000, weights: { comfort: 30, convenience: 20, experience: 50 }, updatedAt: '2026-01-01T00:00:00Z' },
  { tripId: demoTripId, userId: 'demo-jonah', maxBudgetCents: 72000, weights: { comfort: 35, convenience: 35, experience: 30 }, updatedAt: '2026-01-01T00:00:00Z' },
] as unknown as readonly PrivateUserConstraints[]

const demoRecommendation = optimizeTrip({
  tripId: demoTripId,
  catalog: demoCatalog,
  privateConstraints: demoPrivateConstraints,
  maxReturnedAlternatives: 2,
})

const demoPlans = demoRecommendation.plans.map((plan) => ({
  candidateId: plan.candidateId,
  label: plan.label,
  detail: plan.componentSummary,
  share: '$' + (plan.estimatedShareCents / 100).toFixed(0),
  score: String(Math.round(plan.groupFitScore)),
}))

export default function Landing() {
  const [selectedPlan, setSelectedPlan] = useState(0)
  const plan = demoPlans[selectedPlan]

  return <>
    <Seo {...seo} title="Common Ground | Choose together" description="A private decision room for finding a trip plan everyone can afford and enjoy." path="/" />
    <div data-testid="static-landing" className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="cg-page-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="cg-aurora cg-aurora-gold pointer-events-none absolute -right-24 top-10 h-[34rem] w-[34rem]" aria-hidden="true" />
      <div className="cg-aurora cg-aurora-indigo pointer-events-none absolute -left-48 top-[38rem] h-[30rem] w-[30rem]" aria-hidden="true" />
      <header className="relative z-10 mx-auto flex w-full max-w-[90rem] items-center justify-between px-5 py-6 sm:px-8 lg:px-10">
        <Link to="/" className="rounded-lg" aria-label="Common Ground home"><BrandMark /></Link>
        <nav className="hidden items-center gap-2 md:flex" aria-label="Public navigation">
          <a href="#sandbox" className="cg-nav-link">The sandbox</a>
          <a href="#principles" className="cg-nav-link">Why it works</a>
          <Link to="/home" className="cg-button cg-button-secondary cg-button-sm ml-3">Enter preview <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
        </nav>
        <Link to="/home" className="cg-button cg-button-secondary cg-button-sm md:hidden">Enter preview</Link>
      </header>

      <main className="relative z-10 mx-auto max-w-[90rem] px-5 pb-20 sm:px-8 lg:px-10">
        <section className="grid items-center gap-14 pb-24 pt-14 lg:grid-cols-[minmax(0,0.84fr)_minmax(500px,1.16fr)] lg:gap-20 lg:pb-32 lg:pt-24">
          <div className="max-w-2xl">
            <Eyebrow icon={<HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />}>A private decision room for friends</Eyebrow>
            <h1 className="mt-7 max-w-2xl text-5xl font-semibold leading-[1.02] tracking-[-0.07em] sm:text-7xl lg:text-[5.6rem]">Find the plan that feels good for <span className="text-primary">everyone.</span></h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">Common Ground turns private constraints into a shared trip decision. No budget reveals, no endless group chat, just a thoughtful place to meet in the middle.</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/home" className="cg-button cg-button-primary cg-button-lg">Start a real trip <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              <a href="#sandbox" className="cg-button cg-button-ghost cg-button-lg">Explore Miami first <ChevronRight className="h-4 w-4" aria-hidden="true" /></a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-2"><LockKeyhole className="h-3.5 w-3.5 text-success" aria-hidden="true" /> Private inputs stay private</span><span className="inline-flex items-center gap-2"><Compass className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Organizer-curated options</span></div>
          </div>

          <section id="sandbox" className="cg-room relative overflow-hidden" aria-labelledby="sandbox-heading">
            <div className="flex flex-wrap items-start justify-between gap-5 border-b border-border px-5 pb-5 sm:px-7"><div><StatusPill tone="indigo" icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}>Fictional sandbox</StatusPill><h2 id="sandbox-heading" className="mt-4 text-2xl font-semibold tracking-[-0.055em] sm:text-3xl">Miami Weekend</h2><p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">A four-friend preview of how the room makes a recommendation feel shared.</p></div><AvatarStack members={demoMembers} label="Maya, Andre, Priya, and Jonah, fictional friends" /></div>
            <div className="px-5 py-5 sm:px-7"><ProgressRail current={2} labels={['Invite', 'Shape', 'Meet in the middle', 'Decide']} /><div className="mt-6 grid gap-3 sm:grid-cols-3"><Metric label="People" value="04" detail="fictional friends" /><Metric label="Shortlist" value="03" detail="curated plans" tone="indigo" /><Metric label="Private" value="100%" detail="inputs stay hidden" tone="success" /></div></div>
            <div className="cg-room-reveal px-5 py-5 sm:px-7"><div className="flex items-end justify-between gap-4"><div><Eyebrow icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />} tone="indigo">Preview recommendation</Eyebrow><p className="mt-3 text-xl font-semibold tracking-[-0.045em]">{plan.label}</p></div><div className="text-right"><p className="cg-mono text-3xl text-primary">{plan.score}</p><p className="text-[11px] text-muted-foreground">group fit</p></div></div><p className="mt-2 text-sm leading-6 text-muted-foreground">{plan.detail}</p><div className="mt-5 grid gap-3">{demoPlans.map((candidate, index) => <PlanPreview key={candidate.candidateId} {...candidate} selected={selectedPlan === index} onSelect={() => setSelectedPlan(index)} />)}</div><Notice title="The group sees the common ground." icon={<Check className="h-4 w-4" aria-hidden="true" />}>No individual budget, preference weight, or ballot is shown in this group view.</Notice></div>
            <div className="grid gap-3 border-t border-border px-5 py-5 sm:grid-cols-2 sm:px-7"><DemoSignal label="Destination" value="Miami, Florida" icon={<MapPin className="h-4 w-4" aria-hidden="true" />} /><DemoSignal label="Window" value="May 16 to 19, 2026" icon={<CalendarDays className="h-4 w-4" aria-hidden="true" />} /></div>
            <p className="border-t border-border px-5 py-4 text-center text-xs text-muted-foreground sm:px-7">Synthetic data only. This preview does not save, invite, vote, or authenticate.</p>
          </section>
        </section>

        <section id="principles" className="border-t border-border py-20 lg:py-28" aria-labelledby="principles-heading"><div className="grid gap-12 lg:grid-cols-[0.7fr_1.3fr] lg:gap-24"><div><Eyebrow icon={<LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />} tone="success">Designed for the awkward middle</Eyebrow><h2 id="principles-heading" className="mt-5 max-w-lg text-3xl font-semibold leading-tight tracking-[-0.055em] sm:text-5xl">The group sees the common ground, not the private math.</h2></div><div className="grid gap-4 sm:grid-cols-3"><article className="cg-principle"><LockKeyhole className="h-5 w-5 text-success" aria-hidden="true" /><h3 className="mt-10 text-base font-semibold">Private inputs</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">Budgets and weights belong to their owner. The room only sees safe readiness and shared results.</p></article><article className="cg-principle"><Users className="h-5 w-5 text-primary" aria-hidden="true" /><h3 className="mt-10 text-base font-semibold">Curated options</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">An organizer gives the room a finite set of realistic plans to consider together.</p></article><article className="cg-principle"><Sparkles className="h-5 w-5 text-info" aria-hidden="true" /><h3 className="mt-10 text-base font-semibold">Useful clarity</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">Recommendations explain affordability and fit without pretending to predict happiness.</p></article></div></div></section>
        <section className="cg-quiet-cta" aria-labelledby="cta-heading"><div><Eyebrow icon={<Users className="h-3.5 w-3.5" aria-hidden="true" />}>Make the next conversation easier</Eyebrow><h2 id="cta-heading" className="mt-4 max-w-xl text-3xl font-semibold tracking-[-0.05em] sm:text-4xl">A better trip starts with a better way to decide.</h2></div><Link to="/home" className="cg-button cg-button-primary cg-button-lg shrink-0">Enter the preview <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Link></section>
      </main>
      <footer className="relative z-10 border-t border-border px-5 py-8 sm:px-8 lg:px-10"><div className="mx-auto flex max-w-[90rem] flex-col gap-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between"><BrandMark compact /><span>Common Ground · a thoughtful trip decision room</span><span className="cg-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70">Demo / view only</span></div></footer>
    </div>
  </>
}
