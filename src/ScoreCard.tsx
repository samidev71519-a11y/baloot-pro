import type { ComponentRef, Ref } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { TARGET, teams, type Side } from './match';
import { cream, Icon, ui } from './ui';

export function ScoreCard({ side, total, name, height, winner, tiebreak, onEdit, small }: {
  side: Side; total: number; name: string; height: number; winner: Side | null;
  tiebreak: boolean; onEdit: () => void; small: boolean;
}) {
  const color = side === 0 ? '#06503C' : '#BA3F44';
  const suit = side === 0 ? 'spade' : 'heart';
  const size = small ? 15 : 19;
  const finished = winner !== null;
  const remaining = finished ? (winner === side ? 'الفائز' : 'الوصيف') :
    tiebreak ? 'تعادل' : 'باقي ' + (TARGET - total);
  const inset = small ? 10 : 13;
  return (
    <View style={[styles.deck, { height }, winner === side && styles.winner]}>
      <View style={[styles.card, { paddingVertical: height * 0.076 }]}>
        <Image source={require('../assets/majlis/ivory.png')} resizeMode="stretch" style={ui.fill} accessible={false} />
        <View style={styles.keyline} pointerEvents="none" />
        <View style={{ position: 'absolute', top: inset, start: inset }}><Icon name={suit} size={size} color={color} /></View>
        <View style={{ position: 'absolute', bottom: inset, end: inset }}><Icon name={suit} size={size} color={color} flip /></View>
        <Text maxFontSizeMultiplier={1.06} style={[ui.text, { fontSize: small ? 13 : 14, color, lineHeight: 23 }]}>{teams[side]}</Text>
        <Pressable accessibilityRole={finished ? 'text' : 'button'} disabled={finished}
          accessibilityLabel={(finished ? 'قائد ' : 'تعديل اسم قائد ') + teams[side] + '، ' + name}
          style={({ pressed }) => [ui.row, ui.hit, styles.edit, pressed && ui.pressed]} onPress={onEdit}>
          {!finished && <Icon name="edit" size={15} color="#68766D" />}
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.18}
            style={[ui.text, ui.bold, { color: '#20382F', fontSize: small ? 19 : 22, flexShrink: 1 }]}>{name}</Text>
        </Pressable>
        <View style={styles.score}>
          <Text allowFontScaling={false} adjustsFontSizeToFit minimumFontScale={0.22} numberOfLines={1}
            accessibilityLabel={'مجموع ' + teams[side] + ' ' + total}
            style={[styles.number, { color: side === 0 ? '#084535' : '#AA3439',
              fontSize: Math.min(height * .345, 184 / Math.max(1, String(total).length) * (small ? .89 : 1.15)) }]}>
            {total}
          </Text>
        </View>
        <View style={styles.track}>
          <View style={{ height: '100%', borderRadius: 6, width: Math.min(100, total * 100 / TARGET) + '%' as `${number}%`,
            backgroundColor: side === 0 ? '#0B7154' : '#C54A50' }} />
        </View>
        <Text maxFontSizeMultiplier={1.08} style={[ui.text, styles.remaining, { marginTop: height * .03 },
          winner === side && [ui.bold, { color }]]}>{remaining}</Text>
      </View>
    </View>
  );
}

export function Stepper({ side, name, value, invalid, compact, inputRef, onInput, onStep, onSubmit, narrow }: {
  side: Side; name: string; value: string; invalid: boolean; compact: boolean; narrow: boolean;
  inputRef: Ref<ComponentRef<typeof TextInput>>; onInput: (text: string) => void; onStep: (n: 1 | -1) => void; onSubmit: () => void;
}) {
  const label = 'نقاط ' + teams[side] + '، ' + name;
  const step = (delta: 1 | -1) => (
    <Pressable accessibilityRole="button" accessibilityLabel={(delta > 0 ? 'زيادة ' : 'إنقاص ') + label}
      onPress={() => onStep(delta)}
      style={({ pressed }) => [ui.hit, !narrow && styles.step, pressed && ui.pressed]}>
      <Icon name={delta > 0 ? 'plus' : 'minus'} color={cream} size={21} />
    </Pressable>
  );
  return (
    <View style={[ui.row, styles.stepper, { height: compact ? 55 : 66, paddingHorizontal: narrow ? 0 : 5 },
      invalid && { borderColor: '#FFB091' }]}>
      {step(-1)}
      <TextInput ref={inputRef} accessibilityLabel={label} value={value} onChangeText={onInput}
        placeholder="0" placeholderTextColor="#DEDCD3" maxLength={32} keyboardType="number-pad"
        selectTextOnFocus enterKeyHint={side === 0 ? 'next' : 'done'}
        submitBehavior={side === 0 ? 'submit' : 'blurAndSubmit'} onSubmitEditing={onSubmit}
        maxFontSizeMultiplier={1.12} selectionColor="#ECCA86"
        style={[styles.input, { fontSize: value.length >= 3 ? (narrow ? 17 : 21) : (narrow ? 22 : 27) }]} />
      {step(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  deck: { flex: 1, minWidth: 0, borderRadius: 20, backgroundColor: '#D4BE95', paddingBottom: 4,
    boxShadow: '0 9px 15px -4px #001F1980' },
  winner: { boxShadow: '0 0 0 3px #F1CE8D, 0 0 26px #EFBA5370' },
  card: { flex: 1, borderRadius: 19, backgroundColor: '#FFFAF0', alignItems: 'center', overflow: 'hidden' },
  keyline: { position: 'absolute', top: 5, bottom: 5, start: 5, end: 5, borderWidth: 1,
    borderColor: '#BD94556B', borderRadius: 14 },
  edit: { maxWidth: '90%', gap: 6 },
  score: { flex: 1, width: '85%', alignItems: 'center', justifyContent: 'center' },
  number: { fontFamily: 'Score', includeFontPadding: false, letterSpacing: -2.5, paddingEnd: 3, textAlign: 'center' },
  track: { backgroundColor: '#E8E5D8', alignItems: 'flex-end', height: 5, width: '70%', borderRadius: 5 },
  remaining: { color: '#52645A', fontSize: 14, lineHeight: 22 },
  stepper: { flex: 1, minWidth: 0, borderRadius: 16, borderWidth: 1, borderColor: '#D3E7D357', backgroundColor: '#124C40EF' },
  step: { backgroundColor: '#FFFFFF15', borderRadius: 12 },
  input: { flex: 1, minWidth: 0, height: '100%', padding: 0, textAlign: 'center', writingDirection: 'ltr',
    color: cream, fontFamily: 'Score', includeFontPadding: false },
});
