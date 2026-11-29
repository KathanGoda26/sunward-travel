import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { CalendarDays, Clock3, Compass, MapPin, Sunrise, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { errorMessage, money } from '@sunward/shared'
import type { Destination, TravelPackage } from '@sunward/shared'
import { photos } from './assets'

export function Brand() {
  return <Link className="brand" to="/" aria-label="Sunward home">
    <span className="brand-mark"><Sunrise size={22} strokeWidth={2.3} /></span>
    <span>sunward<span className="brand-dot">.</span></span>
  </Link>
}

export function SectionHeading({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return <div className="section-heading">
    <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
    {action}
  </div>
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return <div className="page-title">
    <div><h1>{title}</h1><p>{subtitle}</p></div>
    {action}
  </div>
}

export function DestinationCard({ place }: { place: Destination }) {
  return <Link className="place-card" to={'/destinations/' + place.id}>
    <img src={photos[place.image]} alt={place.alt} loading="lazy" />
    <span className="place-category">{place.category}</span>
    <div className="place-meta">
      <h3>{place.name}</h3>
      <span><MapPin size={14} /> {place.region}</span>
    </div>
  </Link>
}

export function PackageCard({ tour, place, search = '' }: { tour: TravelPackage; place?: Destination; search?: string }) {
  return <article className="package-card">
    <Link className="package-image" to={'/packages/' + tour.id + search} tabIndex={-1} aria-hidden="true">
      <img src={photos[tour.image]} alt="" loading="lazy" />
      <span className="place-category">{tour.pace}</span>
    </Link>
    <div className="package-body">
      <div className="package-meta"><span><MapPin size={15} /> {place?.name}</span><span><Clock3 size={15} /> {tour.duration} days</span></div>
      <h3><Link to={'/packages/' + tour.id + search}>{tour.name}</Link></h3>
      <p>{tour.intro}</p>
      <div className="package-bottom">
        <div><small>From</small><strong>{money(tour.pricePerPerson)}</strong><small> / person</small></div>
        <Link className="button button-outline button-small" to={'/packages/' + tour.id + search}>View trip</Link>
      </div>
    </div>
  </article>
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return <div className="empty">
    <div className="empty-icon"><Compass size={26} /></div>
    <h2>{title}</h2>
    <div>{children}</div>
  </div>
}

export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <div className={error ? 'notice notice-error' : 'notice'} role={error ? 'alert' : 'status'}>{children}</div>
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="field">
    <span>{label}</span>
    {children}
    {hint && <small>{hint}</small>}
  </label>
}

export function Modal({ title, children, close, pending }: { title: string; children: ReactNode; close: () => void; pending?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const node = ref.current
    node?.showModal()
    return () => node?.close()
  }, [])
  return <dialog ref={ref} className="modal" aria-labelledby={titleId} onCancel={(event) => {
    event.preventDefault()
    if (!pending) close()
  }}>
    <div className="modal-header"><h2 id={titleId}>{title}</h2><button type="button" className="icon-button" aria-label="Close dialog" disabled={pending} onClick={close}><X size={22} /></button></div>
    {children}
  </dialog>
}

export function useAction() {
  const lock = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  return {
    pending,
    error,
    async run<T>(action: () => T | Promise<T>) {
      if (lock.current) return
      lock.current = true
      setPending(true)
      setError('')
      try { return await action() }
      catch (err) { setError(errorMessage(err)) }
      finally { lock.current = false; setPending(false) }
    },
  }
}

export function DateText({ children }: { children: ReactNode }) {
  return <span className="inline-icon"><CalendarDays size={16} />{children}</span>
}
