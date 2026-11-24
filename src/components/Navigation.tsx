import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AuthOverlay, signOut, useAuthProfileReady } from 'deepspace'
import { ChevronDown, LogOut, Menu, X } from 'lucide-react'
import { APP_NAME } from '../constants'
import type { Role } from '../constants'
import { nav } from '../nav'
import { cn } from '../lib/utils'
import { Avatar, AvatarFallback, AvatarImage, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './ui'
import { BrandMark, Button, StatusPill } from './common-ground'

export default function Navigation() {
  const { isLoaded, isSignedIn, user, userLoading } = useAuthProfileReady({ requireUser: true })
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const profileReady = !isSignedIn || (!userLoading && !!user)
  const userRole = (user?.role ?? 'anonymous') as Role | 'anonymous'

  useEffect(() => setMobileMenuOpen(false), [location.pathname])

  const visibleNav = nav.filter((item) => {
    if (item.devOnly && !import.meta.env.DEV) return false
    if (!item.roles) return true
    if (!profileReady) return false
    if (userRole === 'admin') return true
    return item.roles.includes(userRole as Role)
  })

  return <>
    <nav data-testid="app-navigation" className="cg-app-nav">
      <div className="mx-auto flex min-h-[4.5rem] max-w-[90rem] items-center gap-5 px-5 sm:px-8 lg:px-10">
        <Link to="/home" className="rounded-lg" aria-label={`${APP_NAME} home`}><BrandMark compact /></Link>
        <span className="hidden h-5 w-px bg-border md:block" aria-hidden="true" />
        <div className="hidden items-center gap-1 md:flex">{visibleNav.map((item) => { const active = location.pathname.startsWith(item.path); return <Link key={item.path} to={item.path} aria-current={active ? 'page' : undefined} className={cn('cg-nav-link', active && 'is-active')}>{item.label}</Link> })}</div>
        <div className="flex-1" />
        <StatusPill tone="muted" icon={<span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />}>Preview mode</StatusPill>
        {!isLoaded ? <div className="cg-skeleton hidden h-10 w-28 sm:block" aria-label="Loading account" /> : isSignedIn && !profileReady ? <div className="flex items-center gap-2 rounded-full border border-border bg-card/60 py-1 pl-1 pr-2.5" aria-label="Loading account"><div className="cg-skeleton h-7 w-7 rounded-full" /><div className="cg-skeleton hidden h-4 w-20 sm:block" /></div> : isSignedIn && user ? <DropdownMenu><DropdownMenuTrigger render={<button aria-label="Account menu" className="group flex min-h-11 items-center gap-2 rounded-full border border-border bg-card/60 py-1 pl-1 pr-2.5 text-sm transition-colors hover:bg-card"><Avatar className="h-7 w-7 ring-1 ring-inset ring-border"><AvatarImage src={user.imageUrl ?? undefined} referrerPolicy="no-referrer" /><AvatarFallback className="text-[11px]">{(user.name?.[0] ?? user.email?.[0] ?? '?').toUpperCase()}</AvatarFallback></Avatar><span data-testid="nav-user-name" className="hidden max-w-[140px] truncate text-foreground sm:inline">{user.name || user.email}</span><ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-150 group-data-[popup-open]:rotate-180" aria-hidden="true" /></button>} /><DropdownMenuContent align="end" className="w-56"><DropdownMenuLabel><div className="truncate font-medium text-foreground">{user.name || 'Signed in'}</div><div data-testid="nav-user-email" className="truncate text-xs font-normal text-muted-foreground">{user.email}</div></DropdownMenuLabel><DropdownMenuSeparator /><DropdownMenuItem onClick={() => signOut()}><LogOut aria-hidden="true" />Sign out</DropdownMenuItem></DropdownMenuContent></DropdownMenu> : <Button data-testid="nav-sign-in-button" size="sm" onClick={() => setShowAuthModal(true)}>Sign in</Button>}
        <button className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border text-muted-foreground transition-colors hover:bg-card hover:text-foreground md:hidden" onClick={() => setMobileMenuOpen((prev) => !prev)} aria-label="Toggle menu" aria-expanded={mobileMenuOpen}>{mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}</button>
      </div>
      {mobileMenuOpen && <div className="border-t border-border bg-card/95 px-5 py-3 backdrop-blur-xl md:hidden">{visibleNav.map((item) => { const active = location.pathname.startsWith(item.path); return <Link key={item.path} to={item.path} aria-current={active ? 'page' : undefined} className={cn('cg-nav-link block py-3', active && 'is-active')}>{item.label}</Link> })}</div>}
    </nav>
    {showAuthModal && <AuthOverlay onClose={() => setShowAuthModal(false)} />}
  </>
}
