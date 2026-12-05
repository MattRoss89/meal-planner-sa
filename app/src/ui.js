// Design tokens and shared UI pieces, matching the web preview.
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, Platform } from 'react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';

// Tafel palette: paper ground, olive ink, sage label colour, amber for training, brick for over budget.
export const LIGHT = {
  bg: '#fbf9f3', surface: '#fbf9f3', sunk: '#f2efe6', ink: '#454b39', muted: '#62675a', line: '#dedbd0', rule: '#454b39', control: '#858979',
  accent: '#454b39', accentInk: '#fbf9f3', accentSoft: '#dfe7d2',
  train: '#85601f', trainSoft: '#f3ead8', bad: '#9a4a35', badSoft: '#f3e2dc', cycle: '#8e4f63', cycleSoft: '#f3e4e8',
  paper: '#dfe7d2', paperInk: '#3d4433', paperLine: '#a9b39a', paperMuted: '#5d6651',
  card: '#ffffff', faint: '#efede5', oil: '#85601f',
};
export const DARK = {
  bg: '#1d201a', surface: '#1d201a', sunk: '#252920', ink: '#e9e6db', muted: '#a3a596', line: '#353a2f', rule: '#e9e6db', control: '#73786a',
  accent: '#e9e6db', accentInk: '#1d201a', accentSoft: '#323a2b',
  train: '#d6a956', trainSoft: '#2f2a1e', bad: '#e08a73', badSoft: '#3a231d', cycle: '#e3a2b4', cycleSoft: '#3a262c',
  paper: '#323a2b', paperInk: '#e4ead9', paperLine: '#56604a', paperMuted: '#b7bfa9',
  card: '#252920', faint: '#2d3128', oil: '#d6a956',
};
const SANS = ', "Helvetica Neue", Helvetica, Arial, sans-serif';
const SERIF = ', "Bodoni 72", Didot, Georgia, serif';
const f = (name, stack = SANS) => (Platform.OS === 'web' ? name + stack : name);
export const FONTS = {
  display: f('BodoniModa_500Medium', SERIF), displayHeavy: f('BodoniModa_500Medium', SERIF),
  body: f('HankenGrotesk_400Regular'), medium: f('HankenGrotesk_400Regular'), semi: f('HankenGrotesk_500Medium'), bold: f('HankenGrotesk_500Medium'),
  slip: f('HankenGrotesk_400Regular'), slipSemi: f('HankenGrotesk_500Medium'),
};
// Itafele (township edition): option C's colours. Deep green, sunshine yellow, coral; bold type.
const C_FONTS = Platform.OS === 'web'
  ? { display: "'Bricolage Grotesque', 'Arial Black', Helvetica, sans-serif", body: 'Inter, Helvetica, Arial, sans-serif' }
  : { display: undefined, body: undefined };
export const ITAFELE_FONTS = {
  display: C_FONTS.display, displayHeavy: C_FONTS.display, body: C_FONTS.body, medium: C_FONTS.body, semi: C_FONTS.body, bold: C_FONTS.body, slip: C_FONTS.body, slipSemi: C_FONTS.body,
};
const C_WEIGHTS = { display: '800', displayHeavy: '800', semi: '600', bold: '700', slipSemi: '600' };
export const ITAFELE_LIGHT = {
  ...LIGHT, bg: '#fffdf5', surface: '#fffdf5', sunk: '#f4efdc', ink: '#141414', muted: '#4f4a3f', line: '#e6dfc8', rule: '#141414', control: '#8a8577',
  accent: '#0b6e4f', accentInk: '#ffffff', accentSoft: '#ffe9a8', primary: '#0b6e4f', primaryInk: '#ffffff', meter: '#0b6e4f',
  train: '#a3471f', trainSoft: '#ffd3c8', bad: '#b3261e', badSoft: '#ffd3c8', card: '#ffffff', faint: '#f1ecdb', oil: '#0b6e4f',
  fonts: ITAFELE_FONTS, weights: C_WEIGHTS, edition: 'itafele',
};
export const ITAFELE_DARK = {
  ...DARK, bg: '#141414', surface: '#141414', sunk: '#1f1f1f', ink: '#fffdf5', muted: '#c9c2ad', line: '#33302a', rule: '#fffdf5', control: '#8a8577',
  accent: '#ffc93c', accentInk: '#141414', accentSoft: '#3a3115', primary: '#ffc93c', primaryInk: '#141414', meter: '#ffc93c',
  train: '#ff8a6b', trainSoft: '#3a2019', bad: '#ff8a6b', badSoft: '#3a2019', card: '#1f1f1f', faint: '#2a2824', oil: '#ffc93c',
  fonts: ITAFELE_FONTS, weights: C_WEIGHTS, edition: 'itafele',
};

export const ThemeCtx = React.createContext(LIGHT);
export const useT = () => React.useContext(ThemeCtx);

export const shadow = {}; // Tafel uses hairlines, not shadows

const PATHS = {
  plan: [['rect', { x: 3.5, y: 5, width: 17, height: 15, rx: 2.5 }], ['path', 'M3.5 10h17M8 3v4M16 3v4']],
  list: [['path', 'M5 11h14l-1.4 7.2A2 2 0 0 1 15.6 20H8.4a2 2 0 0 1-2-1.8L5 11Z'], ['path', 'M9 11V8a3 3 0 0 1 6 0v3']],
  fitness: [['path', 'M3 12h4l2.5-6 4 12 2.5-6H21']],
  settings: [['path', 'M4 7h10M18 7h2M4 17h4M12 17h8'], ['circle', { cx: 16, cy: 7, r: 2 }], ['circle', { cx: 10, cy: 17, r: 2 }]],
  swap: [['path', 'M7 7h11l-3-3M17 17H6l3 3']],
  lock: [['rect', { x: 5, y: 11, width: 14, height: 9, rx: 2 }], ['path', 'M8 11V8a4 4 0 0 1 8 0v3']],
  unlock: [['rect', { x: 5, y: 11, width: 14, height: 9, rx: 2 }], ['path', 'M8 11V8a4 4 0 0 1 7.5-2']],
  clock: [['circle', { cx: 12, cy: 12, r: 8 }], ['path', 'M12 8v4l2.5 2']],
  protein: [['path', 'M12 3c3 4 5 6.5 5 10a5 5 0 0 1-10 0c0-3.5 2-6 5-10Z']],
  refresh: [['path', 'M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5']],
  copy: [['rect', { x: 8, y: 8, width: 12, height: 12, rx: 2 }], ['path', 'M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2']],
  text: [['path', 'M5 6h14M5 10h14M5 14h9M5 18h6']],
  check: [['path', 'm5 12.5 4.5 4.5L19 7.5']],
  heart: [['path', 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z']],
  run: [['circle', { cx: 14, cy: 4.5, r: 1.8 }], ['path', 'm8 21 3-6 3 2v4M6 12l3-4 4 1 2 3 3 1']],
  cook: [['path', 'M4 10h16v5.5A4.5 4.5 0 0 1 15.5 20h-7A4.5 4.5 0 0 1 4 15.5V10Z'], ['path', 'M2.5 10h19M9 6.5c0-1.2 1.2-1.6 1.2-3M13.8 6.5c0-1.2 1.2-1.6 1.2-3']],
  search: [['circle', { cx: 11, cy: 11, r: 6.5 }], ['path', 'm16 16 4 4']],
  keep: [['path', 'M6.5 4h11v16.5L12 16.8l-5.5 3.7V4Z']],
  share: [['path', 'M12 15V4M8 8l4-4 4 4'], ['path', 'M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5']],
  tag: [['path', 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z'], ['circle', { cx: 7.5, cy: 7.5, r: 1.5 }]],
};
export function Icon({ name, size = 20, color, filled }) {
  const t = useT();
  const c = color || t.muted;
  const common = { stroke: c, strokeWidth: 1.8, fill: filled ? c : 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    {PATHS[name].map(([k, v], i) => k === 'path' ? <Path key={i} d={v} {...common} />
      : k === 'rect' ? <Rect key={i} {...v} {...common} /> : <Circle key={i} {...v} {...common} />)}
  </Svg>;
}

export function T({ children, style, muted, size = 15, font = 'body', color, ...p }) {
  const t = useT();
  const w = t.weights && t.weights[font];
  return <Text {...p} style={[{ color: color || (muted ? t.muted : t.ink), fontSize: size, fontFamily: (t.fonts || FONTS)[font] }, w ? { fontWeight: w } : null, style]}>{children}</Text>;
}
// Serif for headlines and big figures, matching the Tafel website.
export function H({ children, size = 18, style, heavy }) {
  return <T size={size} font={heavy ? 'displayHeavy' : 'display'} style={[{ letterSpacing: -0.3, lineHeight: Math.round(size * 1.08) }, style]}>{children}</T>;
}

export function Btn({ title, icon, onPress, kind = 'default', style }) {
  const t = useT();
  const primary = kind === 'primary', ghost = kind === 'ghost';
  if (kind === 'outline') return <TouchableOpacity accessibilityRole="button" onPress={onPress} style={[{
    alignItems: 'center', justifyContent: 'center', paddingVertical: 13, paddingHorizontal: 18, borderWidth: 1, borderColor: t.ink, minHeight: 48,
  }, style]}>
    <T font="semi" size={11.5} style={{ letterSpacing: 1.8, textTransform: 'uppercase' }}>{title}</T>
  </TouchableOpacity>;
  const fg = primary ? t.accentInk : ghost ? t.muted : t.ink;
  if (!primary) return <TouchableOpacity accessibilityRole="button" onPress={onPress} style={[{ paddingVertical: 12, minHeight: 44, justifyContent: 'center' }, style]}>
    <T color={fg} style={{ textDecorationLine: 'underline' }}>{title}</T></TouchableOpacity>;
  return <TouchableOpacity accessibilityRole="button" onPress={onPress} style={[{
    alignItems: 'center', justifyContent: 'center', paddingVertical: 14, paddingHorizontal: 22, backgroundColor: t.primary || t.ink, minHeight: 48,
  }, style]}>
    <T font="semi" size={11.5} color={t.primaryInk || t.bg} style={{ letterSpacing: 1.8, textTransform: 'uppercase' }}>{title}</T>
  </TouchableOpacity>;
}

// A 44 px square icon button with a spoken label.
export function IconBtn({ name, label, onPress, on, color }) {
  const t = useT();
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} accessibilityState={on === undefined ? undefined : { selected: !!on }} onPress={onPress}
    style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
    <Icon name={name} size={19} color={color || t.ink} filled={!!on} />
  </TouchableOpacity>;
}
// A small label: 'sage' for good news (specials), 'line' for plain facts (dates).
export function Tag({ label, tone = 'line', onPress }) {
  const t = useT();
  const body = <T size={12.5} color={tone === 'sage' ? (t === LIGHT ? '#3d4433' : t.ink) : t.muted}>{label}</T>;
  const st = { paddingVertical: 5, paddingHorizontal: 10, backgroundColor: tone === 'sage' ? t.accentSoft : 'transparent', borderWidth: tone === 'sage' ? 0 : 1, borderColor: t.line };
  return onPress ? <TouchableOpacity accessibilityRole="button" onPress={onPress} style={st}>{body}</TouchableOpacity> : <View style={st}>{body}</View>;
}

export function Chip({ label, on, onPress }) {
  const t = useT();
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={{
    borderWidth: on ? 2 : 1, borderColor: on ? t.ink : t.line, backgroundColor: on ? t.accentSoft : 'transparent', paddingVertical: on ? 9 : 10, paddingHorizontal: on ? 13 : 14, marginRight: -1, marginBottom: -1, minHeight: 44, justifyContent: 'center',
  }}>
    <T size={14}>{on ? '✓ ' : ''}{label}</T>
  </TouchableOpacity>;
}
export function Chips({ children }) { return <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{children}</View>; }

export function Section({ title, lead, children, style }) {
  const t = useT();
  return <View style={[{ borderTopWidth: 1, borderColor: t.rule, paddingTop: 16, marginTop: 28, gap: 16 }, style]}>
    {title && <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ width: 6, height: 6, backgroundColor: t.ink }} />
        <T size={11.5} muted style={{ letterSpacing: 1.8, textTransform: 'uppercase' }}>{title}</T></View>
      {lead && <T muted size={13.5}>{lead}</T>}</View>}
    {children}
  </View>;
}
export function Field({ label, children, style }) {
  // flexGrow with an auto basis: shares width in a row, but keeps its natural height when stacked.
  return <View style={[{ gap: 8, flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minWidth: 140 }, style]}><T muted size={11} style={{ letterSpacing: 1.5, textTransform: 'uppercase' }}>{label}</T>{children}</View>;
}

export function NumInput({ value, onChange, placeholder, prefix, align }) {
  const t = useT();
  const [v, setV] = useState(value == null ? '' : String(value));
  useEffect(() => { setV(value == null ? '' : String(value)); }, [value]);
  const commit = () => onChange(v.trim());
  return <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: t.ink }}>
    {prefix && <T muted font="semi" style={{ marginRight: 4 }}>{prefix}</T>}
    <TextInput keyboardType="decimal-pad" value={v} placeholder={placeholder} placeholderTextColor={t.muted}
      onChangeText={setV} onEndEditing={commit} onBlur={commit} returnKeyType="done"
      style={{ flex: 1, paddingVertical: 8, color: t.ink, fontFamily: (t.fonts || FONTS).body, fontSize: 17, textAlign: align || 'left' }} />
  </View>;
}

export function Meter({ value, max, over, height = 6, color }) {
  const t = useT();
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: Math.round(max), now: Math.round(value) }} style={{ height, backgroundColor: t.line }}>
    <View style={{ width: Math.min(100, (value / max) * 100) + '%', height, backgroundColor: color || (over ? t.bad : (t.meter || t.ink)) }} />
  </View>;
}

export function Dashed({ color }) {
  return <View style={{ height: 1, backgroundColor: color, marginVertical: 2 }} />;
}

// Torn-receipt bottom edge.
export function ZigZag() { return null; }
