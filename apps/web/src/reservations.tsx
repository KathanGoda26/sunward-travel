import { useRef, useState } from 'react'
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import { CalendarDays, Luggage, Ticket, Users } from 'lucide-react'
import { addDays, bookingSchema, createClientId, displayDate, localDate, money } from '@sunward/shared'
import type { Booking, TravelPackage } from '@sunward/shared'
import { photos } from './assets'
import { useData } from './data'
import { DateText, EmptyState, Field, Modal, Notice, PageTitle, useAction } from './ui'

const partyOptions = Array.from({ length: 12 }, (_, index) => index + 1)

export function TripTabs() {
  return <nav className="trip-tabs" aria-label="Your workspace">
    <NavLink to="/planner" end><Luggage size={17} /> Itineraries</NavLink>
    <NavLink to="/bookings"><Ticket size={17} /> Bookings</NavLink>
  </nav>
}

export function BookingForm({ tour, start, travelers, close }: { tour: TravelPackage; start?: string; travelers: number; close: () => void }) {
  const data = useData()
  const navigate = useNavigate()
  const action = useAction()
  const [date, setDate] = useState(start && /^\d{4}-\d\d-\d\d$/.test(start) && start >= localDate() ? start : localDate(7))
  const [count, setCount] = useState(Math.min(12, Math.max(1, Math.round(travelers))))
  const [contact, setContact] = useState('')
  const [email, setEmail] = useState('')
  const request = useRef<{ fingerprint: string; key: string } | null>(null)

  return <Modal title="Reserve this trip" close={close} pending={action.pending}>
    <p className="modal-intro">{tour.name} · {tour.duration} days</p>
    <form className="stack" onSubmit={(event) => {
      event.preventDefault()
      void action.run(async () => {
        const values = { packageId: tour.id, startDate: date, travelers: count, contactName: contact, email }
        const fingerprint = JSON.stringify(values)
        if (request.current?.fingerprint !== fingerprint) request.current = { fingerprint, key: createClientId() }
        const booking = await data.createBooking(bookingSchema.parse({ ...values, requestId: request.current.key }))
        navigate('/bookings?ref=' + booking.reference)
      })
    }}>
      <div className="form-grid">
        <Field label="Departure"><input type="date" min={localDate()} required value={date} onChange={(event) => setDate(event.target.value)} /></Field>
        <Field label="Travelers"><select value={count} onChange={(event) => setCount(Number(event.target.value))}>{partyOptions.map((value) => <option key={value}>{value}</option>)}</select></Field>
      </div>
      <Field label="Contact name"><input autoComplete="name" value={contact} onChange={(event) => setContact(event.target.value)} required minLength={2} maxLength={80} placeholder="Full name" /></Field>
      <Field label="Email address"><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} placeholder="you@example.com" /></Field>
      <div className="booking-total"><span>Estimated total</span><strong>{money(tour.pricePerPerson * count)}</strong></div>
      <p className="muted compact">This is a demo reservation. No payment or ticket is issued.</p>
      {action.error && <Notice error>{action.error}</Notice>}
      <button className="button button-primary" type="submit" disabled={action.pending}><Ticket size={18} /> {action.pending ? 'Reserving…' : 'Confirm demo reservation'}</button>
    </form>
  </Modal>
}

function BookingCard({ booking }: { booking: Booking }) {
  const data = useData()
  const action = useAction()
  const [confirm, setConfirm] = useState(false)
  const tour = data.catalog.packages.find((item) => item.id === booking.packageId)
  const end = addDays(booking.startDate, booking.duration - 1)
  const params = new URLSearchParams({ package: booking.packageId, start: booking.startDate, travelers: String(booking.travelers) })
  return <article className="booking-card">
    {tour && <img src={photos[tour.image]} alt="" />}
    <div className="booking-info">
      <div className="booking-status"><span className={booking.status === 'confirmed' ? 'status confirmed' : 'status cancelled'}>{booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}</span><span>{booking.reference}</span></div>
      <h2><Link to={'/packages/' + booking.packageId}>{booking.packageName}</Link></h2>
      <div className="booking-details">
        <DateText>{displayDate(booking.startDate)} – {displayDate(end)}</DateText>
        <span className="inline-icon"><Users size={16} />{booking.travelers} {booking.travelers === 1 ? 'traveler' : 'travelers'}</span>
      </div>
      <p className="muted">Contact {booking.contactName} · {booking.email}</p>
      {booking.status === 'confirmed' && <div className="button-group">
        <Link className="button button-outline button-small" to={'/planner/new?' + params.toString()}><CalendarDays size={16} /> Plan this trip</Link>
        <button className="text-button danger" onClick={() => setConfirm(true)}>Cancel reservation</button>
      </div>}
    </div>
    <div className="booking-price"><span>Total estimate</span><strong>{money(booking.total)}</strong></div>
    {confirm && <Modal title="Cancel this reservation?" close={() => setConfirm(false)} pending={action.pending}>
      <p className="modal-intro">{booking.packageName} on {displayDate(booking.startDate)} will be marked as cancelled.</p>
      {action.error && <Notice error>{action.error}</Notice>}
      <div className="button-group modal-actions">
        <button className="button button-outline" disabled={action.pending} onClick={() => setConfirm(false)}>Keep reservation</button>
        <button className="button button-primary" disabled={action.pending} onClick={() => void action.run(async () => {
          await data.cancelBooking(booking.id)
          setConfirm(false)
        })}>{action.pending ? 'Cancelling…' : 'Cancel reservation'}</button>
      </div>
    </Modal>}
  </article>
}

export function BookingList() {
  const data = useData()
  const [params] = useSearchParams()
  const latest = data.workspace.bookings.find((booking) => booking.reference === params.get('ref') && booking.status === 'confirmed')
  return <div className="container page workspace-page">
    <PageTitle title="My trips" subtitle="Review reservations and manage your itineraries." action={<Link className="button button-primary" to="/packages">Browse packages</Link>} />
    <TripTabs />
    {latest && <Notice>Reservation {latest.reference} is saved for {latest.packageName}.</Notice>}
    {data.workspaceError && <Notice error>{data.workspaceError} <button className="text-button" onClick={() => void data.refresh()}>Retry</button></Notice>}
    {data.loading ? <p className="muted" role="status">Loading reservations…</p> : data.workspace.bookings.length ?
      <div className="workspace-list">{data.workspace.bookings.map((booking) => <BookingCard key={booking.id} booking={booking} />)}</div> :
      <EmptyState title="No reservations yet"><p>Choose a package to make a demo reservation.</p><Link className="button button-outline" to="/packages">Explore packages</Link></EmptyState>}
  </div>
}
