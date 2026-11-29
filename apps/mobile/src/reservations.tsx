import { useRef, useState } from 'react'
import { Alert, StyleSheet, Text, View } from 'react-native'
import { addDays, bookingSchema, createClientId, displayDate, localDate, money } from '@sunward/shared'
import type { Booking } from '@sunward/shared'
import type { TravelWorkspace } from '@sunward/shared/react'
import type { Navigation } from './navigation'
import { Action, colors, DateField, Empty, Field, Meta, Notice, Panel, Stepper, styles, Title, useAction } from './ui'

export function Reserve({ id, data, nav }: { id: string; data: TravelWorkspace; nav: Navigation }) {
  const tour = data.catalog.packages.find((item) => item.id === id)
  const [date, setDate] = useState(localDate(7))
  const [travelers, setTravelers] = useState(2)
  const [contactName, setContact] = useState('')
  const [email, setEmail] = useState('')
  const request = useRef<{ fingerprint: string; key: string } | null>(null)
  const action = useAction()
  if (!tour) return <Empty title="Package unavailable" subtitle="Choose another trip to reserve." label="Explore" press={() => nav.tab('explore')} />
  const packageId = tour.id
  return <View style={styles.stack}>
    <Title title="Reserve this trip" subtitle={tour.name + ' · ' + tour.duration + ' days'} />
    <Panel>
      <DateField label="Departure" value={date} change={setDate} minimum={localDate()} />
      <Stepper label="Travelers" count={travelers} min={1} max={12} change={setTravelers} />
      <Field label="Contact name" autoComplete="name" value={contactName} onChangeText={setContact} placeholder="Full name" maxLength={80} />
      <Field label="Email address" autoComplete="email" inputMode="email" autoCapitalize="none" value={email} onChangeText={setEmail} placeholder="you@example.com" maxLength={254} />
      <View style={bookingStyle.total}><Text style={styles.label}>Estimated total</Text><Text style={styles.heading}>{money(tour.pricePerPerson * travelers)}</Text></View>
      <Text style={styles.small}>This is a demo reservation. No payment or ticket is issued.</Text>
      {action.error !== '' && <Notice text={action.error} error />}
      <Action label={action.pending ? 'Reserving…' : 'Confirm demo reservation'} icon="bookmark" disabled={action.pending} press={() => void action.run(async () => {
        const values = { packageId, startDate: date, travelers, contactName, email }
        const fingerprint = JSON.stringify(values)
        if (request.current?.fingerprint !== fingerprint) request.current = { fingerprint, key: createClientId() }
        const booking = await data.createBooking(bookingSchema.parse({ ...values, requestId: request.current.key }))
        nav.replace({ name: 'bookings', reference: booking.reference })
      })} />
    </Panel>
  </View>
}

function BookingCard({ booking, data, nav }: { booking: Booking; data: TravelWorkspace; nav: Navigation }) {
  const action = useAction()
  const confirmed = booking.status === 'confirmed'
  function cancel() {
    Alert.alert('Cancel this reservation?', booking.packageName + ' on ' + displayDate(booking.startDate) + ' will be marked as cancelled.', [
      { text: 'Keep reservation', style: 'cancel' },
      { text: 'Cancel reservation', style: 'destructive', onPress: () => void action.run(async () => {
        await data.cancelBooking(booking.id)
      }) },
    ])
  }
  return <Panel>
    <View style={styles.row}><Text style={[bookingStyle.status, !confirmed && bookingStyle.cancelled]}>{confirmed ? 'Confirmed' : 'Cancelled'}</Text><Text style={styles.small}>{booking.reference}</Text></View>
    <Text accessibilityRole="header" style={styles.heading}>{booking.packageName}</Text>
    <Meta icon="calendar" text={displayDate(booking.startDate) + ' – ' + displayDate(addDays(booking.startDate, booking.duration - 1))} />
    <Meta icon="users" text={booking.travelers + ' ' + (booking.travelers === 1 ? 'traveler' : 'travelers')} />
    <Text style={styles.small}>Contact {booking.contactName} · {booking.email}</Text>
    <View style={bookingStyle.total}><Text style={styles.label}>Estimated total</Text><Text style={styles.heading}>{money(booking.total)}</Text></View>
    {action.error !== '' && <Notice error text={action.error} />}
    {confirmed && <>
      <Action label="Plan this trip" icon="map" press={() => nav.go({
        name: 'new', packageId: booking.packageId, preferences: { startDate: booking.startDate, travelers: booking.travelers },
      })} />
      <Action label={action.pending ? 'Cancelling…' : 'Cancel reservation'} variant="outline" disabled={action.pending} press={cancel} />
    </>}
  </Panel>
}

export function Bookings({ data, nav, reference }: { data: TravelWorkspace; nav: Navigation; reference?: string }) {
  const { bookings } = data.workspace
  const saved = bookings.find((booking) => booking.reference === reference && booking.status === 'confirmed')
  return <View style={styles.stack}>
    <Title title="Bookings" subtitle="Review your Sunward demo reservations." />
    {saved && <Notice text={'Reservation ' + saved.reference + ' is saved for ' + saved.packageName + '.'} />}
    {data.workspaceError && <Notice error text={data.workspaceError} />}
    {data.loading && bookings.length === 0 ? <Text style={styles.body}>Loading reservations…</Text> :
      bookings.length ? bookings.map((booking) => <BookingCard booking={booking} data={data} nav={nav} key={booking.id} />) :
      <Empty title="No reservations yet" subtitle="Choose a package to make a demo reservation." label="Explore packages" press={() => nav.go({ name: 'explore', mode: 'packages' })} />}
  </View>
}

const bookingStyle = StyleSheet.create({
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.peach, padding: 10, borderRadius: 8, gap: 7 },
  status: { backgroundColor: '#FFF0DB', color: colors.wine, borderRadius: 11, paddingVertical: 4, paddingHorizontal: 8, overflow: 'hidden', fontWeight: '800', fontSize: 12 },
  cancelled: { backgroundColor: '#F5EFEC', color: colors.muted },
})
