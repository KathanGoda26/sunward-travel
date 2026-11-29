import { useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, Check, Clock3, Compass, MapPin, Mountain, Route as RouteIcon, Search, Sun, Ticket, Users, UserRound } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { categories, localDate, matchCatalog, money } from '@sunward/shared'
import type { Category, Destination } from '@sunward/shared'
import { hero, photos } from './assets'
import { useData } from './data'
import { BookingForm } from './reservations'
import { DestinationCard, EmptyState, PackageCard, PageTitle, SectionHeading } from './ui'

export const partyOptions = Array.from({ length: 12 }, (_, index) => index + 1)

function Categories({ selected, change }: { selected?: Category; change: (category?: Category) => void }) {
  return <div className="filter-chips" aria-label="Filter by landscape">
    <button type="button" className="chip" aria-pressed={!selected} onClick={() => change()}>All places</button>
    {categories.map((category) =>
      <button type="button" className="chip" key={category} aria-pressed={selected === category} onClick={() => change(category)}>{category}</button>)}
  </div>
}

function HeroSearch() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [date, setDate] = useState('')
  const [travelers, setTravelers] = useState('2')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const params = new URLSearchParams({ travelers })
    if (query.trim()) params.set('q', query.trim())
    if (date) params.set('start', date)
    navigate('/packages?' + params.toString())
  }

  return <form className="hero-search" role="search" onSubmit={submit}>
    <label><MapPin size={22} /><span><b>Where to?</b><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a destination" aria-label="Destination" maxLength={100} /></span></label>
    <label><CalendarDays size={21} /><span><b>When?</b><input type="date" value={date} min={localDate()} onChange={(event) => setDate(event.target.value)} aria-label="Departure date" /></span></label>
    <label><Users size={22} /><span><b>Who’s going?</b><select value={travelers} onChange={(event) => setTravelers(event.target.value)} aria-label="Travelers">
      {partyOptions.map((count) => <option key={count} value={count}>{count} {count === 1 ? 'traveler' : 'travelers'}</option>)}
    </select></span></label>
    <button type="submit" className="button button-primary"><Search size={19} /> Find a trip</button>
  </form>
}

export function Explore() {
  const { catalog } = useData()
  const [category, setCategory] = useState<Category>()
  const places = matchCatalog(catalog, { category }).destinations
  return <>
    <section className="hero-frame" aria-labelledby="home-title">
      <div className="hero">
        <img className="hero-photo" src={hero} alt="" fetchPriority="high" />
        <div className="hero-content">
          <h1 id="home-title">Go where the<br /><em>sun leads.</em></h1>
          <p>Discover extraordinary places, find a trip that fits, and make every day your own.</p>
        </div>
        <Link className="hero-location" to="/destinations/solhara-dunes"><MapPin size={16} /> Solhara Dunes</Link>
      </div>
      <HeroSearch />
    </section>
    <section className="container home-section" aria-labelledby="destination-title">
      <div className="section-heading">
        <div><h2 id="destination-title">Explore destinations</h2><p>Four different landscapes. Where would you go first?</p></div>
        <Link className="button button-outline" to="/destinations">All destinations</Link>
      </div>
      <Categories selected={category} change={setCategory} />
      <div className="destination-grid">{places.map((place) => <DestinationCard key={place.id} place={place} />)}</div>
    </section>
    <section className="container home-section">
      <SectionHeading title="Curated packages" subtitle="Choose a route with stays, activities, and time to explore." action={<Link className="button button-outline" to="/packages">All packages</Link>} />
      <div className="package-grid">{catalog.packages.filter((tour) => tour.featured).map((tour) =>
        <PackageCard key={tour.id} tour={tour} place={catalog.destinations.find((place) => place.id === tour.destinationId)} />,
      )}</div>
    </section>
    <section className="container home-section">
      <div className="planner-promo">
        <div>
          <RouteIcon size={27} aria-hidden="true" />
          <h2>Give your trip a plan.</h2>
          <p>Start with a blank itinerary or adapt a package. Save the details, set a budget, and pick up where you left off on your phone.</p>
          <Link className="button button-gold" to="/planner/new">Start planning</Link>
        </div>
        <img src={photos.alto} alt="Evening sun over a lake in Alto Vale" loading="lazy" />
      </div>
    </section>
  </>
}

export function SearchResults({ kind }: { kind: 'destinations' | 'packages' }) {
  const { catalog } = useData()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const rawCategory = params.get('category')
  const category = categories.find((name) => name === rawCategory)
  const duration = Number(params.get('days')) || undefined
  const results = matchCatalog(catalog, { query, category, maxDays: duration })
  const isPackages = kind === 'packages'
  const count = results[kind].length
  const bookingParams = new URLSearchParams()
  for (const key of ['start', 'travelers']) {
    const value = params.get(key)
    if (value) bookingParams.set(key, value)
  }

  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  function clear() {
    setParams(bookingParams, { replace: true })
  }

  return <div className="container page">
    <PageTitle title={isPackages ? 'Travel packages' : 'Explore destinations'}
      subtitle={isPackages ? 'Find an itinerary for your dates, budget, and pace.' : 'Discover the places behind Sunward’s original trips.'} />
    <div className="catalog-controls">
      <label className="search-input"><Search size={20} /><input type="search" value={query} onChange={(event) => update('q', event.target.value)} placeholder={isPackages ? 'Search trips or destinations' : 'Search destinations'} aria-label="Search the catalog" maxLength={100} /></label>
      {isPackages && <label className="days-filter"><Clock3 size={19} /><select value={duration ?? ''} aria-label="Maximum trip duration" onChange={(event) => update('days', event.target.value)}>
        <option value="">Any duration</option><option value="3">Up to 3 days</option><option value="5">Up to 5 days</option><option value="7">Up to 7 days</option>
      </select></label>}
    </div>
    <Categories selected={category} change={(value) => update('category', value ?? '')} />
    <p className="results-count" role="status">{count} {count === 1 ? (isPackages ? 'package' : 'destination') : kind}</p>
    {count === 0 ? <EmptyState title="No matches yet"><p>Try a different place, category, or duration.</p><button className="button button-outline" onClick={clear}>Clear filters</button></EmptyState> :
      isPackages ? <div className="package-grid">{results.packages.map((tour) => <PackageCard key={tour.id} tour={tour}
        place={catalog.destinations.find((place) => place.id === tour.destinationId)} search={bookingParams.size ? '?' + bookingParams.toString() : ''} />)}</div> :
        <div className="destination-grid">{results.destinations.map((place) => <DestinationCard key={place.id} place={place} />)}</div>}
  </div>
}

function DetailPhoto({ place, title, subtitle, meta }: { place: Destination; title: string; subtitle: string; meta?: string }) {
  return <div className="detail-photo">
    <img src={photos[place.image]} alt={place.alt} />
    <div><span><MapPin size={17} />{meta ?? place.region}</span><h1>{title}</h1><p>{subtitle}</p></div>
  </div>
}

function MissingDetail({ type }: { type: 'package' | 'destination' }) {
  return <div className="container page"><EmptyState title={'This ' + type + ' is unavailable'}><Link className="button button-outline" to={type === 'package' ? '/packages' : '/destinations'}>Back to {type === 'package' ? 'packages' : 'destinations'}</Link></EmptyState></div>
}

export function DestinationPage() {
  const { id } = useParams()
  const { catalog } = useData()
  const place = catalog.destinations.find((destination) => destination.id === id)
  if (!place) return <MissingDetail type="destination" />
  const packages = catalog.packages.filter((tour) => tour.destinationId === id)
  return <div className="container page detail-page">
    <Link className="breadcrumb" to="/destinations"><Compass size={16} /> Destinations</Link>
    <DetailPhoto place={place} title={place.name} subtitle={place.tagline} />
    <div className="detail-columns">
      <section className="detail-copy"><h2>Get to know {place.name}</h2><p>{place.description}</p>
        <h3>What to explore</h3><ul className="check-list">{place.highlights.map((item) => <li key={item}><Check size={17} />{item}</li>)}</ul>
      </section>
      <aside className="side-card">
        <h2>Plan your visit</h2>
        <div className="fact"><Sun size={20} /><span>Suggested season<strong>{place.bestTime}</strong></span></div>
        <div className="fact"><Mountain size={20} /><span>Landscape<strong>{place.category}</strong></span></div>
        <Link className="button button-primary" to={'/planner/new?destination=' + place.id}><RouteIcon size={18} /> Build an itinerary</Link>
      </aside>
    </div>
    {packages.length > 0 && <section className="detail-section"><SectionHeading title={'Packages in ' + place.name} />
      <div className="package-grid">{packages.map((tour) => <PackageCard key={tour.id} tour={tour} place={place} />)}</div>
    </section>}
  </div>
}

export function PackagePage() {
  const { id } = useParams()
  const { catalog } = useData()
  const [params] = useSearchParams()
  const [booking, setBooking] = useState(false)
  const tour = catalog.packages.find((item) => item.id === id)
  const place = catalog.destinations.find((destination) => destination.id === tour?.destinationId)
  if (!tour || !place) return <MissingDetail type="package" />
  const start = params.get('start') ?? undefined
  const travelers = Number(params.get('travelers')) || 2
  const planParams = new URLSearchParams({ package: tour.id, travelers: String(travelers) })
  if (start) planParams.set('start', start)

  return <div className="container page detail-page">
    <Link className="breadcrumb" to="/packages"><Compass size={16} /> Travel packages</Link>
    <DetailPhoto place={place} title={tour.name} subtitle={tour.intro} meta={place.name} />
    <div className="detail-columns">
      <div className="detail-copy">
        <h2>Your day-by-day route</h2>
        <ol className="itinerary">
          {tour.itinerary.map((day, index) => <li key={day.title}>
            <span className="itinerary-number">{index + 1}</span>
            <div><h3>{day.title}</h3><p>{day.description}</p><div className="stops">{day.stops.map((stop) => <span key={stop}>{stop}</span>)}</div></div>
          </li>)}
        </ol>
        <h2>What’s included</h2>
        <ul className="check-list">{tour.inclusions.map((item) => <li key={item}><Check size={17} />{item}</li>)}</ul>
      </div>
      <aside className="side-card package-aside">
        <span className="small-label">Package price</span>
        <p className="detail-price">{money(tour.pricePerPerson)} <span>/ traveler</span></p>
        <div className="fact"><Clock3 size={20} /><span>Duration<strong>{tour.duration} days · {tour.duration - 1} nights</strong></span></div>
        <div className="fact"><UserRound size={20} /><span>Trip pace<strong>{tour.pace}</strong></span></div>
        <button className="button button-primary" onClick={() => setBooking(true)}><Ticket size={18} /> Reserve this trip</button>
        <Link className="button button-outline" to={'/planner/new?' + planParams.toString()}><RouteIcon size={18} /> Use this itinerary</Link>
        <small>Demo reservations. No payment required.</small>
      </aside>
    </div>
    {booking && <BookingForm tour={tour} start={start} travelers={travelers} close={() => setBooking(false)} />}
  </div>
}
