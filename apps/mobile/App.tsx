import { useEffect, useState } from 'react'
import { BackHandler, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { useTravelWorkspace } from '@sunward/shared/react'
import { client, storage } from './src/data'
import { DestinationDetail, Explore, Home, PackageDetail } from './src/discovery'
import { Bookings, Reserve } from './src/reservations'
import { NewTrip, TripEditor, Trips, WorkspaceSync } from './src/trips'
import type { Navigation, Screen, Tab } from './src/navigation'
import { Action, colors, Icon, IconAction, Notice, styles } from './src/ui'
import type { IconName } from './src/ui'

const tabs: { name: Tab; label: string; icon: IconName }[] = [
  { name: 'home', label: 'Home', icon: 'sunrise' },
  { name: 'explore', label: 'Explore', icon: 'compass' },
  { name: 'trips', label: 'My trips', icon: 'map' },
  { name: 'bookings', label: 'Bookings', icon: 'bookmark' },
]
const home: Screen = { name: 'home' }

function Shell() {
  const data = useTravelWorkspace(client, storage)
  const [stack, setStack] = useState<Screen[]>([home])
  const screen = stack.at(-1) ?? home
  const tab = tabs.find(({ name }) => name === screen.name)?.name ?? stack[0]?.name
  const back = () => setStack((previous) => previous.length > 1 ? previous.slice(0, -1) : previous)
  const nav: Navigation = {
    go(next) { setStack((previous) => [...previous, next]) },
    replace(next) { setStack((previous) => [...previous.slice(0, -1), next]) },
    tab(next) { setStack([{ name: next }]) },
  }

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length < 2) return false
      back()
      return true
    })
    return () => listener.remove()
  }, [stack.length])

  function content() {
    switch (screen.name) {
      case 'home': return <Home catalog={data.catalog} nav={nav} />
      case 'explore': return <Explore catalog={data.catalog} nav={nav} initialMode={screen.mode} initialQuery={screen.query} />
      case 'destination': return <DestinationDetail id={screen.id} catalog={data.catalog} nav={nav} />
      case 'package': return <PackageDetail id={screen.id} catalog={data.catalog} nav={nav} />
      case 'trips': return <Trips data={data} nav={nav} />
      case 'new': return <NewTrip data={data} nav={nav} preset={screen} />
      case 'trip': return <TripEditor id={screen.id} data={data} nav={nav} />
      case 'sync': return <WorkspaceSync data={data} />
      case 'reserve': return <Reserve id={screen.id} data={data} nav={nav} />
      case 'bookings': return <Bookings data={data} nav={nav} reference={screen.reference} />
    }
  }

  const refreshable = screen.name === 'trips' || screen.name === 'bookings'
  return <SafeAreaView style={styles.screen} edges={['top', 'right', 'bottom', 'left']}>
    <StatusBar barStyle="dark-content" />
    <View style={shell.top}>
      {stack.length > 1 && <IconAction name="chevron-left" label="Go back" press={back} />}
      <Pressable accessibilityRole="button" accessibilityLabel="Sunward home" onPress={() => nav.tab('home')} style={shell.brand}>
        <View style={shell.mark}><Icon name="sunrise" color={colors.gold} size={21} /></View>
        <Text style={shell.wordmark}>sunward<Text style={shell.dot}>.</Text></Text>
      </Pressable>
      <View style={shell.spacer} />
      <IconAction name="link-2" label="Sync your devices" press={() => nav.go({ name: 'sync' })} />
    </View>
    <ScrollView key={JSON.stringify(screen)} style={shell.scroll} contentContainerStyle={shell.content}
      keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets keyboardDismissMode="on-drag"
      refreshControl={refreshable ? <RefreshControl refreshing={data.loading} onRefresh={() => void data.refresh()} tintColor={colors.red} colors={[colors.red]} /> : undefined}>
      {data.offline && <View style={shell.offline}>
        <Notice text="You’re viewing the bundled catalog. Connect the API to save trips and reservations." />
        <Action label="Retry connection" variant="outline" press={() => { void data.refreshCatalog(); void data.refresh() }} />
      </View>}
      {content()}
    </ScrollView>
    <View style={shell.bottom} accessibilityRole="tablist">
      {tabs.map(({ name, label, icon }) => <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: name === tab }} style={shell.tab} onPress={() => nav.tab(name)}>
        <View style={[shell.tabIcon, name === tab && shell.tabIconActive]}><Icon name={icon} color={name === tab ? colors.brick : colors.muted} size={20} /></View>
        <Text style={[shell.tabText, name === tab && shell.tabTextActive]}>{label}</Text>
      </Pressable>)}
    </View>
  </SafeAreaView>
}

export default function App() {
  return <SafeAreaProvider><Shell /></SafeAreaProvider>
}

const shell = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 8, alignSelf: 'center', width: '100%', maxWidth: 1032, paddingHorizontal: 16 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  mark: { borderRadius: 10, backgroundColor: colors.plum, width: 33, height: 33, alignItems: 'center', justifyContent: 'center' },
  wordmark: { color: colors.midnight, fontWeight: '900', letterSpacing: -1.75, fontSize: 27 },
  dot: { color: colors.red },
  spacer: { flex: 1 },
  scroll: { flex: 1 },
  content: { width: '100%', maxWidth: 1032, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 24, gap: 13 },
  offline: { gap: 7 },
  bottom: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.white, paddingHorizontal: 7, paddingTop: 5 },
  tab: { flex: 1, minHeight: 52, gap: 3, justifyContent: 'center', alignItems: 'center', paddingBottom: 4 },
  tabIcon: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 3 },
  tabIconActive: { backgroundColor: colors.peach },
  tabText: { color: colors.muted, fontWeight: '700', fontSize: 11, textAlign: 'center' },
  tabTextActive: { color: colors.brick, fontWeight: '900' },
})
