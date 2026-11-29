import Feather from '@expo/vector-icons/Feather'
import { useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import type { TextInputProps } from 'react-native'
import { displayDate, errorMessage, localDate, palette } from '@sunward/shared'

export const colors = {
  ...palette,
  paper: '#FFFAF4',
  white: '#FFFFFF',
  muted: '#625756',
  line: '#E9DDD5',
  peach: '#FFF0E5',
}

export type IconName = ComponentProps<typeof Feather>['name']

export function Icon({ name, size = 18, color = colors.wine }: { name: IconName; size?: number; color?: string }) {
  return <Feather name={name} size={size} color={color} />
}

export function Action({ label, icon, press, variant = 'primary', disabled = false }: {
  label: string; icon?: IconName; press: () => void; variant?: 'primary' | 'outline' | 'gold'; disabled?: boolean
}) {
  const foreground = variant === 'primary' ? colors.white : colors.plum
  return <Pressable onPress={press} accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
    style={({ pressed }) => [styles.button, styles[variant], (pressed || disabled) && styles.dim]}>
    {icon && <Icon name={icon} color={foreground} />}
    <Text style={[styles.buttonLabel, { color: foreground }]}>{label}</Text>
  </Pressable>
}

export function IconAction({ name, label, press, disabled = false }: { name: IconName; label: string; press: () => void; disabled?: boolean }) {
  return <Pressable accessibilityLabel={label} accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
    style={({ pressed }) => [styles.iconButton, (pressed || disabled) && styles.dim]} onPress={press}>
    <Icon name={name} />
  </Pressable>
}

export function Tag({ label, active, press }: { label: string; active: boolean; press: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={press} style={[styles.tag, active && styles.tagActive]}>
    <Text style={[styles.tagLabel, active && styles.tagLabelActive]}>{label}</Text>
  </Pressable>
}

export function Title({ title, subtitle }: { title: string; subtitle?: string }) {
  return <View style={styles.titleBlock}>
    <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    {subtitle && <Text style={styles.body}>{subtitle}</Text>}
  </View>
}

export function Notice({ text, error }: { text: string; error?: boolean }) {
  return <View style={[styles.notice, error && styles.error]} accessibilityRole={error ? 'alert' : undefined}>
    <Icon name={error ? 'alert-circle' : 'info'} />
    <Text style={styles.noticeText}>{text}</Text>
  </View>
}

export function Empty({ title, subtitle, label, press }: { title: string; subtitle: string; label: string; press: () => void }) {
  return <View style={styles.empty}>
    <View style={styles.emptyIcon}><Icon name="compass" size={26} /></View>
    <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
    <Text style={[styles.body, styles.center]}>{subtitle}</Text>
    <Action variant="outline" label={label} press={press} />
  </View>
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput placeholderTextColor="#7A6C69" accessibilityLabel={label} {...props} style={[styles.input, props.multiline && styles.textarea, props.style]} />
  </View>
}

export function Stepper({ label, count, min, max, change }: { label: string; count: number; min: number; max: number; change: (count: number) => void }) {
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.stepper}>
      <IconAction name="minus" label={'Fewer ' + label.toLowerCase()} disabled={count <= min} press={() => change(count - 1)} />
      <Text style={styles.stepValue}>{count}</Text>
      <IconAction name="plus" label={'More ' + label.toLowerCase()} disabled={count >= max} press={() => change(count + 1)} />
    </View>
  </View>
}

function calendarDate(year: number, month: number, day: number) {
  return String(year) + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0')
}

export function DateField({ label, value, change, minimum }: { label: string; value: string; change: (value: string) => void; minimum?: string }) {
  const [open, setOpen] = useState(false)
  const [visibleMonth, setMonth] = useState(() => new Date((value || localDate()) + 'T00:00:00Z'))
  const year = visibleMonth.getUTCFullYear()
  const month = visibleMonth.getUTCMonth()
  const offset = new Date(Date.UTC(year, month, 1)).getUTCDay()
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const header = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(visibleMonth)
  const previous = () => setMonth(new Date(Date.UTC(year, month - 1, 1)))
  const next = () => setMonth(new Date(Date.UTC(year, month + 1, 1)))
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={label + ', ' + displayDate(value)} style={[styles.input, styles.dateInput]} onPress={() => {
      setMonth(new Date((value || localDate()) + 'T00:00:00Z'))
      setOpen(true)
    }}>
      <Icon name="calendar" /><Text style={styles.dateValue}>{displayDate(value) || 'Choose a date'}</Text>
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={styles.modalBackground}>
        <View style={styles.calendar} accessibilityViewIsModal>
          <View style={styles.calendarHeader}>
            <IconAction name="chevron-left" label="Previous month" press={previous} disabled={Boolean(minimum && calendarDate(year, month, 1) <= minimum.slice(0, 7) + '-01')} />
            <Text accessibilityRole="header" style={styles.heading}>{header}</Text>
            <IconAction name="chevron-right" label="Next month" press={next} />
          </View>
          <View style={styles.calendarGrid}>
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => <Text key={day} style={[styles.calendarCell, styles.weekday]}>{day}</Text>)}
            {Array.from({ length: offset }, (_, index) => <View key={'blank' + index} style={styles.calendarCell} />)}
            {Array.from({ length }, (_, index) => {
              const day = index + 1
              const date = calendarDate(year, month, day)
              const disabled = Boolean(minimum && date < minimum)
              return <Pressable key={day} accessibilityRole="button" accessibilityLabel={displayDate(date)} accessibilityState={{ selected: value === date, disabled }}
                disabled={disabled} style={[styles.calendarCell, styles.calendarDay, value === date && styles.calendarSelected, disabled && styles.dim]} onPress={() => { change(date); setOpen(false) }}>
                <Text style={value === date ? styles.tagLabelActive : styles.tagLabel}>{day}</Text>
              </Pressable>
            })}
          </View>
          <Action label="Close calendar" variant="outline" press={() => setOpen(false)} />
        </View>
      </View>
    </Modal>
  </View>
}

export function Meta({ icon, text }: { icon: IconName; text: string }) {
  return <View style={styles.meta}><Icon name={icon} size={15} /><Text style={styles.small}>{text}</Text></View>
}

export function Panel({ children }: { children: ReactNode }) {
  return <View style={styles.panel}>{children}</View>
}

export function useAction() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const lock = useRef(false)
  return {
    pending,
    error,
    async run(action: () => void | Promise<void>) {
      if (lock.current) return
      lock.current = true
      setPending(true)
      setError('')
      try { await action() }
      catch (err) { setError(errorMessage(err)) }
      finally { lock.current = false; setPending(false) }
    },
  }
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  stack: { gap: 15 },
  titleBlock: { gap: 7, marginBottom: 3 },
  title: { color: colors.midnight, fontSize: 37, fontWeight: '900', letterSpacing: -1.7 },
  heading: { color: colors.midnight, fontSize: 22, fontWeight: '800', letterSpacing: -.55 },
  body: { color: colors.muted, fontSize: 16, lineHeight: 23 },
  small: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  label: { color: colors.plum, fontSize: 14, fontWeight: '700' },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, alignItems: 'center' },
  split: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  button: { minHeight: 46, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 8, flexDirection: 'row' },
  buttonLabel: { flexShrink: 1, textAlign: 'center', fontSize: 15, lineHeight: 19, fontWeight: '800' },
  primary: { backgroundColor: colors.red, borderColor: colors.red },
  outline: { backgroundColor: colors.white, borderColor: '#DECFC9' },
  gold: { backgroundColor: colors.gold, borderColor: colors.gold },
  dim: { opacity: .52 },
  iconButton: { width: 42, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  tag: { minHeight: 38, paddingHorizontal: 12, paddingVertical: 7, alignItems: 'center', justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  tagActive: { backgroundColor: colors.plum, borderColor: colors.plum },
  tagLabel: { color: colors.plum, fontSize: 13, fontWeight: '700' },
  tagLabelActive: { color: colors.white, fontSize: 13, fontWeight: '700' },
  notice: { backgroundColor: '#FFF1DB', borderColor: '#ECCCAA', borderWidth: 1, borderRadius: 10, padding: 11, flexDirection: 'row', gap: 8, alignItems: 'center' },
  error: { backgroundColor: '#FFF0EC', borderColor: '#E5B5AF' },
  noticeText: { flex: 1, color: colors.wine, lineHeight: 20, fontSize: 14 },
  empty: { alignItems: 'center', gap: 13, padding: 20, borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: colors.white },
  emptyIcon: { padding: 12, borderRadius: 12, backgroundColor: colors.peach },
  field: { gap: 6 },
  input: { minHeight: 45, borderWidth: 1, borderColor: '#DFD0C7', borderRadius: 9, paddingHorizontal: 11, paddingVertical: 9, color: colors.midnight, backgroundColor: '#FFFDFA', fontSize: 16 },
  textarea: { minHeight: 75, textAlignVertical: 'top' },
  dateInput: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  dateValue: { color: colors.midnight, fontSize: 16, flexShrink: 1 },
  stepper: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  stepValue: { minWidth: 23, textAlign: 'center', fontWeight: '800', color: colors.midnight, fontSize: 16 },
  modalBackground: { flex: 1, padding: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#03071E91' },
  calendar: { width: '100%', maxWidth: 420, borderRadius: 17, backgroundColor: colors.paper, padding: 14, gap: 12 },
  calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 5 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calendarCell: { width: '14.285%', minHeight: 39 },
  weekday: { color: colors.muted, textAlign: 'center', paddingTop: 7, fontSize: 12, fontWeight: '700' },
  calendarDay: { borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  calendarSelected: { backgroundColor: colors.plum },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  panel: { borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 15, gap: 13, backgroundColor: colors.white },
  textLink: { color: colors.brick, fontSize: 14, fontWeight: '800', paddingVertical: 9 },
})
