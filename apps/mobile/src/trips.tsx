import { useState } from 'react'
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { addDays, createClientId, displayDate, estimate, localDate, money, newTripSchema, resizeDays, updateTripSchema } from '@sunward/shared'
import type { Activity, Destination, Trip, UpdateTrip } from '@sunward/shared'
import type { TravelWorkspace } from '@sunward/shared/react'
import { photos } from './data'
import type { Navigation, TripPreferences } from './navigation'
import { Action, colors, DateField, Empty, Field, IconAction, Meta, Notice, Panel, Stepper, styles, Tag, Title, useAction } from './ui'

export function Trips({ data, nav }: { data: TravelWorkspace; nav: Navigation }) {
  const { trips } = data.workspace
  return <View style={styles.stack}>
    <Title title="My trips" subtitle="Your itineraries, dates, and plans in one place." />
    <Action label="New trip" icon="plus" press={() => nav.go({ name: 'new' })} />
    {data.workspaceError && <Notice error text={data.workspaceError} />}
    {data.loading && trips.length === 0 ? <Text accessibilityLiveRegion="polite" style={styles.body}>Loading trips…</Text> :
      trips.length === 0 ? <Empty title="Your next trip starts here" subtitle="Create a blank itinerary or customise a Sunward package." label="Create your first trip" press={() => nav.go({ name: 'new' })} /> :
      trips.map((trip) => {
        const place = data.catalog.destinations.find(({ id }) => id === trip.destinationId)
        return <Pressable key={trip.id} accessibilityRole="button" onPress={() => nav.go({ name: 'trip', id: trip.id })} style={tripStyle.card}>
          {place && <Image source={photos[place.image]} style={tripStyle.cover} />}
          <View style={tripStyle.cardBody}>
            <Text style={styles.heading}>{trip.name}</Text>
            {place && <Meta icon="map-pin" text={place.name} />}
            <Meta icon="calendar" text={displayDate(trip.startDate)} />
            <Meta icon="clock" text={trip.duration + ' days · ' + trip.travelers + ' ' + (trip.travelers === 1 ? 'traveler' : 'travelers')} />
            <Text style={styles.textLink}>Open itinerary</Text>
          </View>
        </Pressable>
      })}
  </View>
}

export function WorkspaceSync({ data }: { data: TravelWorkspace }) {
  const action = useAction()
  const [key, setKey] = useState('')
  const [incoming, setIncoming] = useState('')
  const [feedback, setFeedback] = useState('')
  function disconnect() {
    Alert.alert('Disconnect this device?', 'Keep a copy of your key so you can reconnect to your saved trips and bookings.', [
      { text: 'Stay connected', style: 'cancel' },
      { text: 'Disconnect', style: 'destructive', onPress: () => void action.run(async () => {
        await data.disconnect()
        setKey('')
        setFeedback('Device disconnected.')
      }) },
    ])
  }
  return <View style={styles.stack}>
    <Title title="Sync your devices" subtitle="Open your Sunward workspace on another device connected to the same API." />
    <Panel>
      <Action variant="outline" label={key ? 'Hide workspace key' : 'Show workspace key'} icon="link-2" disabled={action.pending}
        press={() => void action.run(async () => { setKey(key ? '' : await data.getKey()); setFeedback('') })} />
      {key !== '' && <>
        <Text style={styles.label}>Your private workspace key</Text>
        <Text selectable style={tripStyle.key}>{key}</Text>
        <Text style={styles.small}>Anyone with this key can open your workspace. Keep it private.</Text>
      </>}
      <Field label="Link an existing workspace" placeholder="Paste a workspace key" autoCapitalize="none" autoCorrect={false} value={incoming} onChangeText={setIncoming} maxLength={60} />
      {data.linked && <Text style={styles.small}>Linking switches the workspace on this device. Save your current key first.</Text>}
      <Action label={action.pending ? 'Working…' : 'Link workspace'} disabled={action.pending || !incoming.trim()} press={() => void action.run(async () => {
        await data.connect(incoming)
        setIncoming('')
        setKey('')
        setFeedback('Workspace connected.')
      })} />
      {data.linked && <Action label="Disconnect this device" variant="outline" disabled={action.pending} press={disconnect} />}
    </Panel>
    {feedback !== '' && <Notice text={feedback} />}
    {action.error !== '' && <Notice error text={action.error} />}
  </View>
}

function DestinationOptions({ places, current, change, locked }: {
  places: Destination[]; current: string; change: (id: string) => void; locked?: boolean
}) {
  return <View style={tripStyle.field}>
    <Text style={styles.label}>Destination</Text>
    {locked ? <Meta icon="map-pin" text={places.find(({ id }) => id === current)?.name ?? 'Package destination'} /> :
      <View style={styles.row}>{places.map((place) => <Tag label={place.name} key={place.id} active={place.id === current} press={() => change(place.id)} />)}</View>}
  </View>
}

export function NewTrip({ data, nav, preset }: { data: TravelWorkspace; nav: Navigation; preset: {
  packageId?: string; destinationId?: string; preferences?: TripPreferences
} }) {
  const tour = data.catalog.packages.find(({ id }) => id === preset.packageId)
  const [destination, setDestination] = useState(tour?.destinationId ?? preset.destinationId ?? data.catalog.destinations[0]?.id ?? '')
  const [name, setName] = useState(tour?.name ?? '')
  const [start, setStart] = useState(preset.preferences?.startDate || localDate(7))
  const [duration, setDuration] = useState(tour?.duration ?? 4)
  const [number, setNumber] = useState(preset.preferences?.travelers ?? 2)
  const action = useAction()
  return <View style={styles.stack}>
    <Title title="Plan a trip" subtitle={tour ? 'Set your dates to customise the ' + tour.name + ' itinerary.' : 'Choose a destination and dates to start your itinerary.'} />
    <Panel>
      <Field label="Trip name" placeholder="e.g. A week in the hills" value={name} onChangeText={setName} maxLength={80} />
      <DestinationOptions places={data.catalog.destinations} current={destination} change={setDestination} locked={Boolean(tour)} />
      <DateField label="Start date" value={start} change={setStart} />
      <View style={styles.row}>
        {tour ? <Meta icon="clock" text={tour.duration + ' days'} /> : <Stepper label="Days" min={1} max={30} count={duration} change={setDuration} />}
        <Stepper label="Travelers" min={1} max={12} count={number} change={setNumber} />
      </View>
      {action.error !== '' && <Notice error text={action.error} />}
      <Action label={action.pending ? 'Creating…' : 'Create itinerary'} icon="map" disabled={action.pending} press={() => void action.run(async () => {
        const plan = await data.createTrip(newTripSchema.parse({
          name, destinationId: destination, startDate: start, duration, travelers: number, packageId: tour?.id,
        }))
        nav.replace({ name: 'trip', id: plan.id })
      })} />
    </Panel>
  </View>
}

function ActivityFields({ activity, index, length, change, move, remove }: {
  activity: Activity; index: number; length: number; change: (patch: Partial<Activity>) => void; move: (direction: number) => void; remove: () => void
}) {
  return <View style={tripStyle.activity}>
    <Field label="Activity" value={activity.title} onChangeText={(title) => change({ title })} maxLength={100} placeholder="Name this activity" />
    <View style={styles.row}>
      <View style={tripStyle.flex}><Field label="Time" value={activity.time} onChangeText={(time) => change({ time })} placeholder="e.g. 09:30" maxLength={5} /></View>
      <View style={tripStyle.flex}><Field label="Cost (₹)" value={activity.cost ? String(activity.cost) : ''} onChangeText={(cost) => change({ cost: Number(cost.replace(/[^0-9]/g, '')) })} inputMode="numeric" maxLength={8} placeholder="0" /></View>
    </View>
    <Field label="Activity notes" value={activity.notes} onChangeText={(notes) => change({ notes })} maxLength={300} placeholder="Meetup point or ticket details" />
    <View style={[styles.row, tripStyle.activityActions]}>
      <IconAction name="chevron-up" label="Move activity earlier" disabled={index === 0} press={() => move(-1)} />
      <IconAction name="chevron-down" label="Move activity later" disabled={index === length - 1} press={() => move(1)} />
      <IconAction name="trash-2" label="Remove activity" press={remove} />
    </View>
  </View>
}

function Editor({ trip, data, nav, onSave }: { trip: Trip; data: TravelWorkspace; nav: Navigation; onSave: (revision: number) => void }) {
  const action = useAction()
  const [draft, setDraft] = useState<UpdateTrip>(() => updateTripSchema.parse(trip))
  const [activeDay, setActiveDay] = useState(0)
  const day = draft.days[activeDay]!
  const subtotal = draft.travelers * trip.packagePricePerPerson
  const total = estimate(draft, trip.packagePricePerPerson)
  const patch = (values: Partial<UpdateTrip>) => setDraft((previous) => ({ ...previous, ...values }))
  const changeDay = (values: Partial<typeof day>) => patch({
    days: draft.days.map((item, index) => index === activeDay ? { ...item, ...values } : item),
  })

  function changeDuration(duration: number) {
    const apply = () => {
      patch({ duration, days: resizeDays(draft.days, duration) })
      setActiveDay(Math.min(activeDay, duration - 1))
    }
    if (!draft.days.slice(duration).some((item) => item.title || item.activities.length)) return apply()
    Alert.alert('Remove the last days?', 'Activities after day ' + duration + ' will be removed from this itinerary.', [
      { text: 'Keep current length', style: 'cancel' }, { text: 'Shorten trip', style: 'destructive', onPress: apply },
    ])
  }

  function move(index: number, offset: number) {
    const next = [...day.activities]
    const other = next[index + offset]
    const current = next[index]
    if (!current || !other) return
    next[index] = other
    next[index + offset] = current
    changeDay({ activities: next })
  }

  function remove() {
    Alert.alert('Delete this trip?', 'The itinerary and its activities will be removed from your workspace.', [
      { text: 'Keep trip', style: 'cancel' },
      { text: 'Delete trip', style: 'destructive', onPress: () => void action.run(async () => {
        await data.deleteTrip(trip.id)
        nav.tab('trips')
      }) },
    ])
  }

  return <View style={styles.stack}>
    <Panel>
      <Text accessibilityRole="header" style={styles.heading}>Trip details</Text>
      <Field label="Trip name" value={draft.name} onChangeText={(name) => patch({ name })} maxLength={80} />
      <DestinationOptions places={data.catalog.destinations} current={draft.destinationId} change={(destinationId) => patch({ destinationId })} locked={Boolean(trip.packageId)} />
      <DateField label="Start date" value={draft.startDate} change={(startDate) => patch({ startDate })} />
      <View style={styles.row}>
        <Stepper label="Days" min={1} max={30} count={draft.duration} change={changeDuration} />
        <Stepper label="Travelers" min={1} max={12} count={draft.travelers} change={(travelers) => patch({ travelers })} />
      </View>
      <Field label="Trip notes" value={draft.notes} onChangeText={(notes) => patch({ notes })} multiline maxLength={1000} placeholder="Packing list, accommodation, or reminders" />
    </Panel>
    <Text accessibilityRole="header" style={styles.heading}>Daily itinerary</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={tripStyle.days}>
      {draft.days.map((_, index) => <Tag key={index} label={'Day ' + (index + 1)} active={activeDay === index} press={() => setActiveDay(index)} />)}
    </ScrollView>
    <Panel>
      <Meta icon="calendar" text={displayDate(addDays(draft.startDate, activeDay))} />
      <Field label="Day title" value={day.title} onChangeText={(title) => changeDay({ title })} maxLength={100} placeholder="e.g. Arrival and a sunset walk" />
      {day.activities.map((activity, index) => <ActivityFields key={activity.id} activity={activity} index={index} length={day.activities.length}
        change={(values) => changeDay({ activities: day.activities.map((item) => item.id === activity.id ? { ...item, ...values } : item) })}
        move={(direction) => move(index, direction)} remove={() => changeDay({ activities: day.activities.filter((item) => item.id !== activity.id) })} />)}
      <Action variant="outline" icon="plus" label="Add activity" disabled={day.activities.length >= 20}
        press={() => changeDay({ activities: [...day.activities, { id: createClientId(), title: '', time: '', notes: '', cost: 0 }] })} />
    </Panel>
    <Panel>
      <Text accessibilityRole="header" style={styles.heading}>Trip budget</Text>
      <View style={styles.split}><Text style={styles.body}>Package</Text><Text style={styles.label}>{money(subtotal)}</Text></View>
      <View style={styles.split}><Text style={styles.body}>Activities</Text><Text style={styles.label}>{money(total - subtotal)}</Text></View>
      <View style={tripStyle.total}><Text style={styles.label}>Estimated total</Text><Text style={styles.heading}>{money(total)}</Text></View>
      <Text style={styles.small}>Activity costs are for your whole group.</Text>
      {action.error !== '' && <>
        <Notice error text={action.error} />
        <Action label="Reload saved version" variant="outline" press={() => void data.refresh()} />
      </>}
      <Action icon="save" label={action.pending ? 'Saving…' : 'Save itinerary'} disabled={action.pending} press={() => void action.run(async () => {
        const updated = await data.updateTrip(trip.id, updateTripSchema.parse(draft))
        onSave(updated.revision)
      })} />
      <Action label="Delete trip" icon="trash-2" variant="outline" disabled={action.pending} press={remove} />
    </Panel>
  </View>
}

export function TripEditor({ id, data, nav }: { id: string; data: TravelWorkspace; nav: Navigation }) {
  const [savedRevision, setSaved] = useState<number>()
  const trip = data.workspace.trips.find((item) => item.id === id)
  if (!trip && data.loading) return <Text style={styles.body}>Loading itinerary…</Text>
  if (!trip) return <Empty title="Trip unavailable" subtitle={data.workspaceError || 'Open the workspace that created this itinerary.'} label="My trips" press={() => nav.tab('trips')} />
  return <View style={styles.stack}>
    <Title title={trip.name} subtitle={displayDate(trip.startDate) + ' – ' + displayDate(addDays(trip.startDate, trip.duration - 1))} />
    {savedRevision === trip.revision && <Notice text="Itinerary saved." />}
    <Editor trip={trip} data={data} nav={nav} key={trip.id + ':' + trip.revision} onSave={setSaved} />
  </View>
}

const tripStyle = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 14, overflow: 'hidden' },
  cardBody: { padding: 13, gap: 5 },
  cover: { height: 118, width: '100%' },
  field: { gap: 7 },
  days: { gap: 7, paddingVertical: 2 },
  key: { color: colors.plum, backgroundColor: colors.peach, padding: 10, borderRadius: 8, fontSize: 15 },
  activity: { borderColor: colors.line, borderWidth: 1, borderRadius: 11, padding: 10, backgroundColor: colors.paper, gap: 8 },
  activityActions: { justifyContent: 'flex-end' },
  flex: { flex: 1, minWidth: 95 },
  total: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 7, borderTopWidth: 1, borderColor: colors.line, paddingTop: 11 },
})
