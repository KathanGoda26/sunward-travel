import { useState } from 'react'
import { CalendarDays, ChevronDown, ChevronUp, Clipboard, Clock3, Link2, MapPin, Plus, Route as RouteIcon, Save, Trash2, Users, Wallet } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { addDays, createClientId, displayDate, estimate, localDate, money, newTripSchema, resizeDays, updateTripSchema } from '@sunward/shared'
import type { Activity, Trip, TripDay, UpdateTrip } from '@sunward/shared'
import { photos } from './assets'
import { useData } from './data'
import { TripTabs } from './reservations'
import { DateText, EmptyState, Field, Modal, Notice, PageTitle, useAction } from './ui'

function LinkDevices() {
  const data = useData()
  const action = useAction()
  const [share, setShare] = useState('')
  const [entered, setEntered] = useState('')
  const [feedback, setFeedback] = useState('')
  const [disconnect, setDisconnect] = useState(false)
  return <details className="sync-panel">
    <summary><Link2 size={19} /> Sync your devices <ChevronDown size={18} className="summary-chevron" /></summary>
    <div className="sync-body">
      <p>Use your workspace key to open the same trips and reservations on another device connected to this API.</p>
      <div className="button-group">
        <button className="button button-outline button-small" disabled={action.pending} onClick={() => void action.run(async () => {
          setShare(share ? '' : await data.getKey())
          setFeedback('')
        })}>{share ? 'Hide workspace key' : 'Show workspace key'}</button>
        {data.linked && <button className="text-button danger" onClick={() => setDisconnect(true)}>Disconnect this device</button>}
      </div>
      {share && <div className="stack">
        <Field label="Your private workspace key" hint="Anyone with this key can open your workspace. Keep it private."><input readOnly value={share} onFocus={(event) => event.target.select()} /></Field>
        {navigator.clipboard && <button className="button button-outline button-small" disabled={action.pending} onClick={() => void action.run(async () => {
          await navigator.clipboard.writeText(share)
          setFeedback('Workspace key copied.')
        })}><Clipboard size={16} /> Copy key</button>}
      </div>}
      <form className="sync-form" onSubmit={(event) => {
        event.preventDefault()
        void action.run(async () => {
          await data.connect(entered)
          setEntered('')
          setShare('')
          setFeedback('Workspace connected.')
        })
      }}>
        <Field label="Link an existing workspace" hint={data.linked ? 'Linking switches the workspace on this device. Save your current key first.' : undefined}>
          <input value={entered} onChange={(event) => setEntered(event.target.value)} placeholder="Paste a workspace key" required autoComplete="off" spellCheck={false} maxLength={60} />
        </Field>
        <button className="button button-outline" type="submit" disabled={action.pending}>Link workspace</button>
      </form>
      {feedback && <Notice>{feedback}</Notice>}
      {action.error && <Notice error>{action.error}</Notice>}
    </div>
    {disconnect && <Modal title="Disconnect this device?" close={() => setDisconnect(false)} pending={action.pending}>
      <p className="modal-intro">Keep a copy of your key so you can reconnect to your saved trips and bookings.</p>
      {action.error && <Notice error>{action.error}</Notice>}
      <div className="button-group modal-actions">
        <button className="button button-outline" disabled={action.pending} onClick={() => setDisconnect(false)}>Stay connected</button>
        <button className="button button-primary" disabled={action.pending} onClick={() => void action.run(async () => {
          await data.disconnect(); setShare(''); setFeedback('Device disconnected.'); setDisconnect(false)
        })}>Disconnect</button>
      </div>
    </Modal>}
  </details>
}

export function Plans() {
  const data = useData()
  return <div className="container page workspace-page">
    <PageTitle title="My trips" subtitle="Your itineraries, travel dates, and plans in one place." action={<Link className="button button-primary" to="/planner/new"><Plus size={18} /> New trip</Link>} />
    <TripTabs />
    <LinkDevices />
    {data.workspaceError && <Notice error>{data.workspaceError} <button className="text-button" onClick={() => void data.refresh()}>Retry</button></Notice>}
    <div className="workspace-toolbar"><h2>Saved itineraries</h2>{data.linked && <button className="text-button" disabled={data.loading} onClick={() => void data.refresh()}>Refresh</button>}</div>
    {data.loading ? <p className="muted" role="status">Loading trips…</p> : data.workspace.trips.length ?
      <div className="workspace-list">
        {data.workspace.trips.map((trip) => {
          const place = data.catalog.destinations.find(({ id }) => id === trip.destinationId)
          return <article key={trip.id} className="saved-trip">
            {place && <img src={photos[place.image]} alt="" />}
            <div>
              <p className="inline-icon muted"><MapPin size={16} />{place?.name}</p>
              <h3><Link to={'/planner/' + trip.id}>{trip.name}</Link></h3>
              <div className="booking-details"><DateText>{displayDate(trip.startDate)}</DateText><span className="inline-icon"><Clock3 size={16} />{trip.duration} days</span>
                <span className="inline-icon"><Users size={16} />{trip.travelers}</span>
              </div>
            </div>
            <Link className="button button-outline" to={'/planner/' + trip.id}>Open itinerary</Link>
          </article>
        })}
      </div> :
      <EmptyState title="Your next trip starts here"><p>Create an itinerary from scratch or start with a Sunward package.</p><Link className="button button-outline" to="/planner/new">Create your first trip</Link></EmptyState>}
  </div>
}

export function NewPlan() {
  const { catalog, createTrip } = useData()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const pack = catalog.packages.find((item) => item.id === params.get('package'))
  const initialPlace = catalog.destinations.find((item) => item.id === params.get('destination'))
  const [name, setName] = useState(pack?.name ?? '')
  const [destination, setDestination] = useState(pack?.destinationId ?? initialPlace?.id ?? '')
  const [start, setStart] = useState(params.get('start') || localDate(7))
  const [duration, setDuration] = useState(pack?.duration ?? 4)
  const [travelers, setTravelers] = useState(Math.min(12, Math.max(1, Math.round(Number(params.get('travelers')) || 2))))
  const action = useAction()

  return <div className="container page">
    <Link className="breadcrumb" to="/planner"><RouteIcon size={16} /> My trips</Link>
    <PageTitle title="Plan a trip" subtitle={pack ? 'Set your dates to import and customise the ' + pack.name + ' itinerary.' : 'Set the dates and destination, then put together your daily itinerary.'} />
    <form className="panel new-plan stack" onSubmit={(event) => {
      event.preventDefault()
      void action.run(async () => {
        const trip = await createTrip(newTripSchema.parse({
          name, destinationId: destination, startDate: start, duration, travelers, packageId: pack?.id,
        }))
        navigate('/planner/' + trip.id)
      })
    }}>
      <Field label="Trip name"><input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. A week in the hills" required minLength={2} maxLength={80} /></Field>
      <Field label="Destination"><select required disabled={Boolean(pack)} value={destination} onChange={(event) => setDestination(event.target.value)}>
        <option value="">Choose a destination</option>
        {catalog.destinations.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
      </select></Field>
      <div className="form-grid three">
        <Field label="Start date"><input type="date" required value={start} onChange={(event) => setStart(event.target.value)} /></Field>
        <Field label="Number of days"><input type="number" required min={1} max={30} disabled={Boolean(pack)} value={duration || ''} onChange={(event) => setDuration(Number(event.target.value))} /></Field>
        <Field label="Travelers"><input type="number" required min={1} max={12} value={travelers || ''} onChange={(event) => setTravelers(Number(event.target.value))} /></Field>
      </div>
      {action.error && <Notice error>{action.error}</Notice>}
      <button type="submit" className="button button-primary align-start" disabled={action.pending}><RouteIcon size={18} /> {action.pending ? 'Creating…' : 'Create itinerary'}</button>
    </form>
  </div>
}

function DayEditor({ day, index, start, change }: { day: TripDay; index: number; start: string; change: (day: TripDay) => void }) {
  function updateActivity(activityIndex: number, patch: Partial<Activity>) {
    change({ ...day, activities: day.activities.map((item, position) => position === activityIndex ? { ...item, ...patch } : item) })
  }
  function move(activityIndex: number, offset: number) {
    const activities = [...day.activities]
    const position = activityIndex + offset
    const active = activities[activityIndex]
    const adjacent = activities[position]
    if (!active || !adjacent) return
    activities[activityIndex] = adjacent
    activities[position] = active
    change({ ...day, activities })
  }
  return <section className="day-editor">
    <div className="day-heading"><span className="itinerary-number">{index + 1}</span><div><h3>Day {index + 1}</h3><p>{displayDate(addDays(start, index))}</p></div></div>
    <Field label="Day title"><input maxLength={100} placeholder="e.g. Arrival and a sunset walk" value={day.title} onChange={(event) => change({ ...day, title: event.target.value })} /></Field>
    <div className="activity-list">
      {day.activities.map((activity, position) => <div key={activity.id} className="activity-editor">
        <div className="activity-fields">
          <Field label="Activity"><input required maxLength={100} value={activity.title} onChange={(event) => updateActivity(position, { title: event.target.value })} /></Field>
          <Field label="Time"><input type="time" value={activity.time} onChange={(event) => updateActivity(position, { time: event.target.value })} /></Field>
          <Field label="Cost (₹)"><input type="number" min={0} max={10000000} value={activity.cost || ''} placeholder="0" onChange={(event) => updateActivity(position, { cost: Number(event.target.value) })} /></Field>
        </div>
        <Field label="Activity notes"><input maxLength={300} value={activity.notes} onChange={(event) => updateActivity(position, { notes: event.target.value })} placeholder="Meetup point, tickets, or other details" /></Field>
        <div className="activity-actions">
          <button type="button" className="icon-button" aria-label="Move activity earlier" disabled={position === 0} onClick={() => move(position, -1)}><ChevronUp size={17} /></button>
          <button type="button" className="icon-button" aria-label="Move activity later" disabled={position === day.activities.length - 1} onClick={() => move(position, 1)}><ChevronDown size={17} /></button>
          <button type="button" className="icon-button danger" aria-label="Remove activity" onClick={() => change({ ...day, activities: day.activities.filter((item) => item.id !== activity.id) })}><Trash2 size={16} /></button>
        </div>
      </div>)}
    </div>
    <button type="button" className="button button-outline button-small" disabled={day.activities.length >= 20} onClick={() => change({
      ...day,
      activities: [...day.activities, { id: createClientId(), title: '', time: '', notes: '', cost: 0 }],
    })}><Plus size={17} /> Add activity</button>
  </section>
}

function Editor({ trip, saved }: { trip: Trip; saved: (revision: number) => void }) {
  const data = useData()
  const navigate = useNavigate()
  const action = useAction()
  const [draft, setDraft] = useState<UpdateTrip>(() => updateTripSchema.parse(trip))
  const [confirm, setConfirm] = useState(false)
  const [shortenTo, setShortenTo] = useState<number>()
  const total = estimate(draft, trip.packagePricePerPerson)
  const subtotal = draft.travelers * trip.packagePricePerPerson

  function patch(change: Partial<UpdateTrip>) {
    setDraft((previous) => ({ ...previous, ...change }))
  }
  function changeDuration(duration: number) {
    if (draft.days.slice(duration).some((day) => day.title || day.activities.length)) {
      setShortenTo(duration)
      return
    }
    patch({ duration, days: resizeDays(draft.days, duration) })
  }

  return <>
    <form className="editor-layout" onSubmit={(event) => {
      event.preventDefault()
      void action.run(async () => {
        const updated = await data.updateTrip(trip.id, updateTripSchema.parse(draft))
        saved(updated.revision)
      })
    }}>
      <div className="stack">
        <section className="panel stack">
          <h2>Trip details</h2>
          <div className="form-grid">
            <Field label="Trip name"><input required minLength={2} maxLength={80} value={draft.name} onChange={(event) => patch({ name: event.target.value })} /></Field>
            <Field label="Destination"><select value={draft.destinationId} disabled={Boolean(trip.packageId)} onChange={(event) => patch({ destinationId: event.target.value })}>
              {data.catalog.destinations.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
            </select></Field>
          </div>
          <div className="form-grid three">
            <Field label="Start date"><input type="date" required value={draft.startDate} onChange={(event) => patch({ startDate: event.target.value })} /></Field>
            <Field label="Number of days"><select value={draft.duration} onChange={(event) => changeDuration(Number(event.target.value))}>
              {Array.from({ length: 30 }, (_, index) => <option key={index + 1}>{index + 1}</option>)}
            </select></Field>
            <Field label="Travelers"><input type="number" min={1} max={12} required value={draft.travelers || ''} onChange={(event) => patch({ travelers: Number(event.target.value) })} /></Field>
          </div>
          <Field label="Trip notes"><textarea rows={3} value={draft.notes} maxLength={1000} onChange={(event) => patch({ notes: event.target.value })} placeholder="Packing list, accommodation details, or reminders" /></Field>
        </section>
        <section className="stack" aria-labelledby="days-title">
          <h2 id="days-title">Daily itinerary</h2>
          {draft.days.map((day, index) => <DayEditor key={index} day={day} index={index} start={draft.startDate} change={(next) => patch({
            days: draft.days.map((item, position) => position === index ? next : item),
          })} />)}
        </section>
      </div>
      <aside className="side-card editor-summary">
        <h2><Wallet size={21} /> Trip budget</h2>
        <div className="budget-row"><span>Package</span><b>{money(subtotal)}</b></div>
        <div className="budget-row"><span>Activities</span><b>{money(total - subtotal)}</b></div>
        <div className="budget-row budget-total"><span>Estimated total</span><strong>{money(total)}</strong></div>
        <small>Activity costs are for your whole group.</small>
        {action.error && !confirm && <Notice error>{action.error} <button type="button" className="text-button" onClick={() => void data.refresh()}>Reload saved version</button></Notice>}
        <button type="submit" className="button button-primary" disabled={action.pending}><Save size={17} /> {action.pending ? 'Saving…' : 'Save itinerary'}</button>
        <button type="button" className="text-button danger" onClick={() => setConfirm(true)}>Delete trip</button>
      </aside>
    </form>
    {shortenTo !== undefined && <Modal title="Remove the last days?" close={() => setShortenTo(undefined)}>
      <p className="modal-intro">Shortening the trip removes the activities scheduled after day {shortenTo}.</p>
      <div className="button-group modal-actions">
        <button type="button" className="button button-outline" onClick={() => setShortenTo(undefined)}>Keep current length</button>
        <button type="button" className="button button-primary" onClick={() => {
          patch({ duration: shortenTo, days: resizeDays(draft.days, shortenTo) })
          setShortenTo(undefined)
        }}>Shorten trip</button>
      </div>
    </Modal>}
    {confirm && <Modal title="Delete this trip?" close={() => setConfirm(false)} pending={action.pending}>
      <p className="modal-intro">The itinerary and its activities will be removed from your workspace.</p>
      {action.error && <Notice error>{action.error}</Notice>}
      <div className="button-group modal-actions">
        <button className="button button-outline" disabled={action.pending} onClick={() => setConfirm(false)}>Keep trip</button>
        <button className="button button-primary" disabled={action.pending} onClick={() => void action.run(async () => {
          await data.deleteTrip(trip.id)
          navigate('/planner')
        })}>{action.pending ? 'Deleting…' : 'Delete trip'}</button>
      </div>
    </Modal>}
  </>
}

export function PlanEditor() {
  const { id } = useParams()
  const data = useData()
  const [saved, setSaved] = useState<number>()
  const trip = data.workspace.trips.find((plan) => plan.id === id)
  if (!trip && data.loading) return <div className="container page"><p role="status">Loading itinerary…</p></div>
  if (!trip) return <div className="container page"><EmptyState title="Trip unavailable">
    <p>{data.workspaceError || 'Open your workspace or link the device that created this itinerary.'}</p>
    <Link className="button button-outline" to="/planner">Back to my trips</Link>
  </EmptyState></div>
  return <div className="container page">
    <Link className="breadcrumb" to="/planner"><RouteIcon size={16} /> My trips</Link>
    <PageTitle title={trip.name} subtitle={displayDate(trip.startDate) + ' – ' + displayDate(addDays(trip.startDate, trip.duration - 1))}
      action={<Link className="button button-outline" to="/bookings"><CalendarDays size={18} /> Bookings</Link>} />
    {saved === trip.revision && <Notice>Itinerary saved.</Notice>}
    <Editor key={trip.id + ':' + trip.revision} trip={trip} saved={setSaved} />
  </div>
}
