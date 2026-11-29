import { useEffect, useState } from 'react'
import { Compass, Luggage, Menu, X } from 'lucide-react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useTravelWorkspace } from '@sunward/shared/react'
import { client, DataContext, storage } from './data'
import { DestinationPage, Explore, PackagePage, SearchResults } from './discovery'
import { BookingList } from './reservations'
import { NewPlan, PlanEditor, Plans } from './planner'
import { Brand, EmptyState, Notice } from './ui'

const navigation = [
  { label: 'Explore', path: '/' },
  { label: 'Destinations', path: '/destinations' },
  { label: 'Packages', path: '/packages' },
  { label: 'Trip planner', path: '/planner/new' },
]

function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setOpen(false) }, [pathname])
  return <header className="site-header">
    <div className="header-inner">
      <Brand />
      <nav id="primary-navigation" aria-label="Main navigation" className={open ? 'primary-nav open' : 'primary-nav'}>
        {navigation.map(({ label, path }) => <NavLink key={path} to={path} end={path === '/'}>{label}</NavLink>)}
        <NavLink className="mobile-bookings" to="/bookings">Bookings</NavLink>
      </nav>
      <div className="header-tools">
        <NavLink className="button button-outline header-trips" to="/planner" end><Luggage size={17} /> <span>My trips</span></NavLink>
        <button className="icon-button menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-controls="primary-navigation" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </div>
  </header>
}

function SiteFooter() {
  return <footer className="site-footer">
    <div className="footer-inner">
      <div><Brand /><p>Original destinations, itineraries, and images.<br />Bookings are demo reservations.</p></div>
      <nav aria-label="Footer navigation">
        <Link to="/destinations">Destinations</Link><Link to="/packages">Packages</Link>
        <Link to="/planner">My trips</Link><Link to="/bookings">Bookings</Link>
      </nav>
    </div>
  </footer>
}

export function NotFound() {
  return <div className="container page"><EmptyState title="This page took a detour">
    <p>Try exploring the catalog or return to your trip list.</p>
    <Link className="button button-primary" to="/"><Compass size={18} /> Explore Sunward</Link>
  </EmptyState></div>
}

export function App() {
  const data = useTravelWorkspace(client, storage)
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0); setOpenPageTitle(pathname) }, [pathname])
  return <DataContext.Provider value={data}>
    <a href="#main-content" className="skip-link">Skip to content</a>
    <SiteHeader />
    {data.offline && <div className="container offline"><Notice>
      <span>You’re viewing the bundled catalog. Connect the API to save trips and bookings.</span>
      <button type="button" className="text-button" onClick={() => void data.refreshCatalog()}>Retry connection</button>
    </Notice></div>}
    <main id="main-content">
      <Routes>
        <Route path="/" element={<Explore />} />
        <Route path="/destinations" element={<SearchResults kind="destinations" />} />
        <Route path="/destinations/:id" element={<DestinationPage />} />
        <Route path="/packages" element={<SearchResults kind="packages" />} />
        <Route path="/packages/:id" element={<PackagePage />} />
        <Route path="/planner" element={<Plans />} />
        <Route path="/planner/new" element={<NewPlan />} />
        <Route path="/planner/:id" element={<PlanEditor />} />
        <Route path="/bookings" element={<BookingList />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </main>
    <SiteFooter />
  </DataContext.Provider>
}

function setOpenPageTitle(path: string) {
  const section = path.split('/')[1]
  const names: Record<string, string> = { destinations: 'Destinations', packages: 'Travel packages', planner: 'Trip planner', bookings: 'Bookings' }
  document.title = 'Sunward | ' + (names[section ?? ''] ?? 'Find your next trip')
}
