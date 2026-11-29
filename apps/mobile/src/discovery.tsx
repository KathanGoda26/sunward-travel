import { useState } from 'react'
import { Image, ImageBackground, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { categories, matchCatalog, money } from '@sunward/shared'
import type { Catalog, Category, Destination, TravelPackage } from '@sunward/shared'
import { hero, photos } from './data'
import type { BrowseMode, Navigation } from './navigation'
import { Action, colors, Empty, Field, Icon, Meta, Panel, styles, Tag, Title } from './ui'

function PlaceCard({ place, width, press }: { place: Destination; width: number; press: () => void }) {
  return <Pressable style={[travel.placeCard, { width }]} onPress={press} accessibilityRole="button" accessibilityLabel={place.name + ', ' + place.category}>
    <ImageBackground source={photos[place.image]} style={travel.placePhoto}>
      <LinearGradient colors={['#03071E00', '#03071EDC']} locations={[0.2, 1]} style={StyleSheet.absoluteFill} />
      <Text style={travel.category}>{place.category}</Text>
      <View style={travel.placeLabel}>
        <Text style={travel.placeTitle}>{place.name}</Text>
        <View style={travel.placeLocation}><Icon name="map-pin" color={colors.gold} size={14} /><Text style={travel.placeRegion}>{place.region}</Text></View>
      </View>
    </ImageBackground>
  </Pressable>
}

function PackageCard({ tour, place, width, press }: { tour: TravelPackage; place?: Destination; width: number; press: () => void }) {
  return <Pressable onPress={press} accessibilityRole="button" accessibilityLabel={tour.name + ', ' + tour.duration + ' days, from ' + money(tour.pricePerPerson)} style={[travel.packageCard, { width }]}>
    <Image source={photos[tour.image]} style={travel.packagePhoto} resizeMode="cover" accessible={false} />
    <View style={travel.packageBody}>
      <View style={styles.row}><Meta icon="map-pin" text={place?.name ?? 'Sunward'} /><Meta icon="clock" text={tour.duration + ' days'} /></View>
      <Text style={styles.heading}>{tour.name}</Text>
      <Text style={styles.body}>{tour.intro}</Text>
      <View style={travel.packagePriceRow}><View><Text style={styles.small}>From</Text><Text style={travel.price}>{money(tour.pricePerPerson)}</Text></View><Text style={styles.textLink}>View trip</Text></View>
    </View>
  </Pressable>
}

function useGrid() {
  const { width } = useWindowDimensions()
  const { left, right } = useSafeAreaInsets()
  const contentWidth = Math.max(200, Math.min(width - left - right - 32, 1000))
  const placeColumns = contentWidth >= 708 ? 4 : 2
  const packageColumns = contentWidth >= 868 ? 3 : contentWidth >= 598 ? 2 : 1
  const gridWidth = (columns: number) => Math.floor((contentWidth - 12 * (columns - 1)) / columns)
  return { placeWidth: gridWidth(placeColumns), packageWidth: gridWidth(packageColumns), large: width >= 620 }
}

function PlaceGrid({ places, nav }: { places: Destination[]; nav: Navigation }) {
  const { placeWidth } = useGrid()
  return <View style={travel.grid}>{places.map((place) => <PlaceCard key={place.id} place={place} width={placeWidth} press={() => nav.go({ name: 'destination', id: place.id })} />)}</View>
}

function PackageGrid({ packages, catalog, nav }: { packages: TravelPackage[]; catalog: Catalog; nav: Navigation }) {
  const { packageWidth } = useGrid()
  return <View style={travel.grid}>{packages.map((tour) => <PackageCard key={tour.id} tour={tour} width={packageWidth}
    place={catalog.destinations.find(({ id }) => id === tour.destinationId)}
    press={() => nav.go({ name: 'package', id: tour.id })} />)}</View>
}

export function Home({ catalog, nav }: { catalog: Catalog; nav: Navigation }) {
  const [query, setQuery] = useState('')
  const { large } = useGrid()
  function search() { nav.go({ name: 'explore', mode: 'packages', query: query.trim() }) }
  return <View style={travel.sections}>
    <View style={travel.hero}>
      <ImageBackground style={[travel.heroImage, large && travel.heroImageLarge]} source={hero}>
        <LinearGradient colors={['#03071EE8', '#37061793', '#37061715']} start={{ x: 0, y: 0 }} end={{ x: 1, y: .15 }} style={StyleSheet.absoluteFill} />
        <View style={travel.heroBody}>
          <Text accessibilityRole="header" style={[travel.heroTitle, large && travel.heroTitleLarge]}>Go where the{'\n'}<Text style={travel.accent}>sun leads.</Text></Text>
          <Text style={travel.heroCopy}>Discover extraordinary places, find a trip that fits, and make every day your own.</Text>
        </View>
        <Pressable style={travel.heroLocation} accessibilityRole="button" onPress={() => nav.go({ name: 'destination', id: 'solhara-dunes' })}>
          <Icon name="map-pin" size={14} color={colors.gold} /><Text style={travel.heroLocationText}>Solhara Dunes</Text>
        </Pressable>
      </ImageBackground>
    </View>
    <View style={travel.homeSearch}>
      <Field label="Where to?" placeholder="Find a destination" value={query} onChangeText={setQuery} maxLength={100} returnKeyType="search" onSubmitEditing={search} />
      <Action label="Find a trip" icon="search" press={search} />
    </View>
    <View style={styles.stack}>
      <View style={styles.split}>
        <Text accessibilityRole="header" style={styles.heading}>Explore destinations</Text>
        <Pressable accessibilityRole="button" onPress={() => nav.go({ name: 'explore', mode: 'destinations' })}><Text style={styles.textLink}>View all</Text></Pressable>
      </View>
      <PlaceGrid places={catalog.destinations} nav={nav} />
    </View>
    <View style={styles.stack}>
      <View style={styles.split}>
        <Text accessibilityRole="header" style={styles.heading}>Curated packages</Text>
        <Pressable accessibilityRole="button" onPress={() => nav.go({ name: 'explore', mode: 'packages' })}><Text style={styles.textLink}>View all</Text></Pressable>
      </View>
      <PackageGrid packages={catalog.packages.filter(({ featured }) => featured)} catalog={catalog} nav={nav} />
    </View>
    <LinearGradient colors={[colors.midnight, colors.plum, colors.wine]} style={travel.promo}>
      <Icon name="map" color={colors.gold} size={27} />
      <Text style={travel.promoTitle}>Give your trip a plan.</Text>
      <Text style={travel.heroCopy}>Set a budget, build each day, and keep your itinerary in sync across devices.</Text>
      <Action label="Start planning" variant="gold" press={() => nav.go({ name: 'new' })} />
    </LinearGradient>
    <Text style={styles.small}>Sunward’s destinations, itineraries, and imagery are original. Reservations are for demonstration.</Text>
  </View>
}

export function Explore({ catalog, nav, initialMode, initialQuery }: { catalog: Catalog; nav: Navigation; initialMode?: BrowseMode; initialQuery?: string }) {
  const [mode, setMode] = useState<BrowseMode>(initialMode ?? 'destinations')
  const [query, setQuery] = useState(initialQuery ?? '')
  const [category, setCategory] = useState<Category>()
  const [days, setDays] = useState<number>()
  const found = matchCatalog(catalog, { query, category, maxDays: days })
  return <View style={styles.stack}>
    <Title title="Explore" subtitle="Find a landscape or choose a complete itinerary." />
    <View style={styles.row}>
      <Tag label="Destinations" active={mode === 'destinations'} press={() => setMode('destinations')} />
      <Tag label="Packages" active={mode === 'packages'} press={() => setMode('packages')} />
    </View>
    <Field label="Search" placeholder={mode === 'destinations' ? 'Search destinations' : 'Search trip packages'} value={query} onChangeText={setQuery} maxLength={100} clearButtonMode="while-editing" />
    <View style={styles.row}>
      <Tag label="All places" active={!category} press={() => setCategory(undefined)} />
      {categories.map((item) => <Tag key={item} label={item} active={item === category} press={() => setCategory(item)} />)}
    </View>
    {mode === 'packages' && <View style={styles.row}>
      {[undefined, 3, 5, 7].map((value) => <Tag key={value ?? 'any'} label={value ? 'Up to ' + value + ' days' : 'Any duration'} active={value === days} press={() => setDays(value)} />)}
    </View>}
    <Text style={styles.small}>{found[mode].length} {found[mode].length === 1 ? (mode === 'packages' ? 'package' : 'destination') : mode}</Text>
    {found[mode].length === 0 ? <Empty title="No matches yet" subtitle="Try a different search or filter." label="Clear filters" press={() => { setQuery(''); setCategory(undefined); setDays(undefined) }} />
      : mode === 'destinations' ? <PlaceGrid places={found.destinations} nav={nav} /> : <PackageGrid packages={found.packages} catalog={catalog} nav={nav} />}
  </View>
}

function DetailCover({ place, title, subtitle }: { place: Destination; title: string; subtitle: string }) {
  return <View style={travel.hero}>
    <ImageBackground source={photos[place.image]} style={travel.detailPhoto}>
      <LinearGradient colors={['#03071E16', '#03071EE8']} locations={[.15, 1]} style={StyleSheet.absoluteFill} />
      <View style={travel.detailBody}>
        <Text style={travel.detailTag}>{place.region}</Text>
        <Text accessibilityRole="header" style={travel.detailTitle}>{title}</Text>
        <Text style={travel.heroCopy}>{subtitle}</Text>
      </View>
    </ImageBackground>
  </View>
}

export function DestinationDetail({ id, catalog, nav }: { id: string; catalog: Catalog; nav: Navigation }) {
  const place = catalog.destinations.find((item) => item.id === id)
  if (!place) return <Empty title="Destination unavailable" subtitle="Find another place in the catalog." label="Explore" press={() => nav.tab('explore')} />
  const packages = catalog.packages.filter((tour) => tour.destinationId === id)
  return <View style={styles.stack}>
    <DetailCover place={place} title={place.name} subtitle={place.tagline} />
    <Panel>
      <Text accessibilityRole="header" style={styles.heading}>Get to know {place.name}</Text>
      <Text style={styles.body}>{place.description}</Text>
      <Meta icon="sun" text={place.bestTime} />
      <Meta icon="map" text={place.category} />
      <Action label="Build an itinerary" icon="map" press={() => nav.go({ name: 'new', destinationId: id })} />
    </Panel>
    <Text accessibilityRole="header" style={styles.heading}>What to explore</Text>
    <Panel>{place.highlights.map((item) => <Meta key={item} icon="check" text={item} />)}</Panel>
    {packages.length > 0 && <><Text accessibilityRole="header" style={styles.heading}>Packages in {place.name}</Text><PackageGrid packages={packages} catalog={catalog} nav={nav} /></>}
  </View>
}

export function PackageDetail({ id, catalog, nav }: { id: string; catalog: Catalog; nav: Navigation }) {
  const tour = catalog.packages.find((item) => item.id === id)
  const place = catalog.destinations.find((item) => item.id === tour?.destinationId)
  if (!tour || !place) return <Empty title="Package unavailable" subtitle="Find another itinerary in the catalog." label="View packages" press={() => nav.replace({ name: 'explore', mode: 'packages' })} />
  return <View style={styles.stack}>
    <DetailCover place={place} title={tour.name} subtitle={tour.intro} />
    <Panel>
      <View style={styles.split}><Text style={travel.detailPrice}>{money(tour.pricePerPerson)}</Text><Text style={styles.small}>Per traveler</Text></View>
      <View style={styles.row}><Meta icon="clock" text={tour.duration + ' days · ' + (tour.duration - 1) + ' nights'} /><Meta icon="user" text={tour.pace} /></View>
      <Action label="Reserve this trip" icon="bookmark" press={() => nav.go({ name: 'reserve', id })} />
      <Action label="Use this itinerary" icon="map" variant="outline" press={() => nav.go({ name: 'new', packageId: id })} />
      <Text style={styles.small}>Demo reservations. No payment required.</Text>
    </Panel>
    <Text accessibilityRole="header" style={styles.heading}>Your day-by-day route</Text>
    {tour.itinerary.map((day, index) => <Panel key={day.title}>
      <View style={styles.row}><Text style={travel.dayNumber}>{index + 1}</Text><Text style={[styles.heading, travel.dayTitle]}>{day.title}</Text></View>
      <Text style={styles.body}>{day.description}</Text>
      {day.stops.map((stop) => <Meta icon="map-pin" text={stop} key={stop} />)}
    </Panel>)}
    <Text accessibilityRole="header" style={styles.heading}>What’s included</Text>
    <Panel>{tour.inclusions.map((item) => <Meta key={item} icon="check" text={item} />)}</Panel>
  </View>
}

const travel = StyleSheet.create({
  sections: { gap: 22 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  hero: { borderRadius: 18, overflow: 'hidden', backgroundColor: colors.plum },
  heroImage: { minHeight: 306, justifyContent: 'space-between' },
  heroImageLarge: { minHeight: 385 },
  heroBody: { gap: 13, padding: 21, paddingTop: 41 },
  heroTitle: { color: colors.white, fontSize: 47, letterSpacing: -3, lineHeight: 46, fontWeight: '900' },
  heroTitleLarge: { fontSize: 68, lineHeight: 66 },
  accent: { color: colors.gold },
  heroCopy: { color: '#FFF5EA', fontSize: 16, lineHeight: 23, maxWidth: 380 },
  heroLocation: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 5, margin: 14, paddingVertical: 7, paddingHorizontal: 9, borderRadius: 20, backgroundColor: '#370617BC', borderWidth: 1, borderColor: '#FFFFFF65' },
  heroLocationText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  homeSearch: { gap: 10, marginTop: -10, borderWidth: 1, borderColor: colors.line, padding: 13, borderRadius: 13, backgroundColor: colors.white },
  placeCard: { height: 167, borderRadius: 13, overflow: 'hidden', backgroundColor: colors.plum },
  placePhoto: { flex: 1, padding: 9, justifyContent: 'space-between' },
  category: { alignSelf: 'flex-start', backgroundColor: '#FFFAF4EE', color: colors.plum, fontSize: 11, paddingVertical: 4, paddingHorizontal: 7, fontWeight: '800', borderRadius: 8, overflow: 'hidden' },
  placeLabel: { gap: 4 },
  placeTitle: { color: colors.white, fontSize: 18, fontWeight: '900', letterSpacing: -.45 },
  placeLocation: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  placeRegion: { color: '#FFF1E8', fontSize: 11, flexShrink: 1 },
  packageCard: { overflow: 'hidden', borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  packagePhoto: { width: '100%', aspectRatio: 1.97 },
  packageBody: { padding: 13, gap: 9, flex: 1 },
  packagePriceRow: { paddingTop: 8, marginTop: 'auto', borderTopWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { color: colors.plum, fontSize: 20, fontWeight: '900' },
  promo: { borderRadius: 16, padding: 19, gap: 11 },
  promoTitle: { color: colors.white, fontSize: 27, fontWeight: '900', letterSpacing: -.75 },
  detailPhoto: { minHeight: 265, justifyContent: 'flex-end' },
  detailBody: { gap: 7, padding: 17 },
  detailTag: { color: colors.gold, fontSize: 14, fontWeight: '800' },
  detailTitle: { color: colors.white, fontSize: 39, fontWeight: '900', letterSpacing: -1.5 },
  detailPrice: { color: colors.plum, fontSize: 30, fontWeight: '900', letterSpacing: -1 },
  dayNumber: { color: colors.wine, backgroundColor: colors.peach, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, overflow: 'hidden', fontWeight: '800' },
  dayTitle: { flexShrink: 1 },
})
