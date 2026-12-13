import { Image, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

export const fonts = {
  Arabic: require('../assets/fonts/NotoSansArabic-SemiBold.ttf'),
  ArabicBold: require('../assets/fonts/NotoSansArabic-ExtraBold.ttf'),
  Score: require('../assets/fonts/DMSans-Bold.ttf'),
};

const art = {
  edit: require('../assets/majlis/edit.png'),
  saved: require('../assets/majlis/saved.png'),
  heart: require('../assets/majlis/heart.png'),
  spade: require('../assets/majlis/spade.png'),
  cup: require('../assets/majlis/cup.png'),
  ornament: require('../assets/majlis/ornament.png'),
  undo: require('../assets/majlis/undo.png'),
  tick: require('../assets/majlis/tick.png'),
  clock: require('../assets/majlis/clock.png'),
  new: require('../assets/majlis/new.png'),
  plus: require('../assets/majlis/plus.png'),
  minus: require('../assets/majlis/minus.png'),
  close: require('../assets/majlis/close.png'),
};

export const ink = '#073E32';
export const gold = '#F1CE8D';
export const cream = '#FFFAF0';
export const ui = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  rtl: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center' },
  text: { color: cream, fontFamily: 'Arabic', fontSize: 16, textAlign: 'center', writingDirection: 'rtl', includeFontPadding: false },
  bold: { fontFamily: 'ArabicBold' },
  fill: { position: 'absolute', top: 0, start: 0, width: '100%', height: '100%' },
  grow: { flex: 1, minWidth: 0 },
  hit: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  pressed: { opacity: 0.72, transform: [{ scale: 0.98 }] },
  line: { height: 1, flex: 1, backgroundColor: '#E7D8AD45' },
  error: { color: '#FFCBAB', fontSize: 14, lineHeight: 23, marginTop: 6 },
  outline: { borderWidth: 1, borderColor: '#EADBBC57', borderRadius: 12, backgroundColor: '#07382F50' },
  primary: { borderRadius: 15, overflow: 'hidden', backgroundColor: gold, borderBottomColor: '#B78947', borderBottomWidth: 3 },
  disabled: { opacity: 0.65 },
});

type IconName = keyof typeof art;
export function Icon({ name, size = 20, color = gold, flip = false }: {
  name: IconName; size?: number; color?: string; flip?: boolean;
}) {
  return <Image accessible={false} source={art[name]} resizeMode="contain"
    style={{ width: size, height: name === 'ornament' ? size / 3 : size, tintColor: color,
      transform: [{ rotate: flip ? '180deg' : '0deg' }] }} />;
}

export function Action({ label, icon, onPress, kind = 'plain', style, disabled, height = 52 }: {
  label: string; icon?: IconName; onPress: () => void; kind?: 'primary' | 'plain' | 'outline';
  style?: StyleProp<ViewStyle>; disabled?: boolean; height?: number;
}) {
  const primary = kind === 'primary';
  const outline = kind === 'outline';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      disabled={disabled} onPress={onPress}
      style={({ pressed }) => [ui.hit, ui.rtl, { gap: 8, paddingHorizontal: 10 },
        primary && [ui.primary, { minHeight: height }], outline && ui.outline,
        style, disabled && ui.disabled, pressed && ui.pressed]}>
      {primary && <Image accessible={false} source={require('../assets/majlis/gold.png')} style={ui.fill} resizeMode="stretch" />}
      {icon && <Icon name={icon} color={primary ? ink : gold} size={outline ? 18 : 22} />}
      <Text maxFontSizeMultiplier={1.25}
        style={[ui.text, { fontSize: outline ? 14 : 16 }, primary && [ui.bold, { color: ink, fontSize: 18 }]]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Brand({ small }: { small: boolean }) {
  return (
    <View style={[ui.row, { gap: 5 }]} accessible accessibilityLabel="Baloot Pro">
      <Image source={require('../assets/majlis/mark.png')} style={{ width: small ? 39 : 44, height: 43 }} resizeMode="contain" />
      <Text allowFontScaling={false} style={{ color: cream, fontFamily: 'Score', fontSize: small ? 21 : 23, letterSpacing: -1 }}>
        Baloot <Text style={{ color: gold }}>Pro</Text>
      </Text>
    </View>
  );
}
