import { useFonts } from 'expo-font';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator, Image, Keyboard, KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { board, play, TARGET, type Move, type Result, type Side } from '../src/match';
import { MatchSheet, type Sheet } from '../src/MatchSheet';
import { ScoreCard, Stepper } from '../src/ScoreCard';
import { useMatchStorage } from '../src/storage';
import { Action, Brand, fonts, gold, Icon, ink, ui } from '../src/ui';

function margin(points: number) {
  if (points === 1) return 'بفارق نقطة واحدة';
  if (points === 2) return 'بفارق نقطتين';
  return 'بفارق ' + points + (points % 100 >= 3 && points % 100 <= 10 ? ' نقاط' : ' نقطة');
}

function Ornament({ flip }: { flip?: boolean }) {
  return (
    <View style={[flip ? ui.rtl : ui.row, { gap: 3 }]}>
      <View style={{ height: 1, width: 33, backgroundColor: '#E7C48185' }} />
      <Icon name="ornament" flip={!flip} size={29} />
    </View>
  );
}

export default function HomeScreen() {
  const [loaded, fontError] = useFonts(fonts);
  const { match, update, status } = useMatchStorage();
  const { height, width } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const first = useRef<ComponentRef<typeof TextInput>>(null);
  const second = useRef<ComponentRef<typeof TextInput>>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [message, setMessage] = useState<Omit<Result, 'match'>>({});
  useEffect(() => {
    if (!message.notice) return;
    const timer = setTimeout(() => setMessage({}), 2400);
    return () => clearTimeout(timer);
  }, [message]);

  if (!match || (!loaded && !fontError)) {
    return <View style={[styles.page, ui.row]}><ActivityIndicator size="large" color={gold} /></View>;
  }

  const available = height - safe.top - safe.bottom;
  const compact = available < 710;
  const tiny = available < 610;
  const narrow = width < 370;
  const spacing = tiny ? 10 : compact ? 15 : Math.min(25, available * .028);
  const gap = narrow ? 28 : Math.min(width * .088, 62);
  const padding = Math.max(narrow ? 10 : 16, safe.left, safe.right);
  const cardWidth = (Math.min(682, width - 2 * padding) - gap) / 2;
  const cardHeight = tiny ? 190 : Math.min(312, Math.max(204, Math.min(width * .62, available * .341)));
  const { totals, round, winner, tiebreak } = board(match);
  const finished = winner !== null;
  const title = finished ? 'انتهت المباراة' : (tiebreak ? 'جولة الحسم ' : 'الجولة ') + round;
  const target = finished ? 'الجولة ' + round : tiebreak ? 'تعادل عند ' + totals[0] + ' نقطة' : 'الهدف ' + TARGET + ' نقطة';

  const open = (next: Sheet) => {
    Keyboard.dismiss();
    setMessage({});
    setSheet(next);
  };

  const act = (move: Move) => {
    const { match: next, ...feedback } = play(match, move);
    setSheet(null);
    setMessage(feedback);
    update(next, move.type === 'restart');
    if (feedback.side !== undefined) {
      (feedback.side === 0 ? first : second).current?.focus();
    } else if (move.type === 'add' || move.type === 'restart') {
      Keyboard.dismiss();
      scroll.current?.scrollTo({ y: 0, animated: false });
    }
  };

  const card = (side: Side) => (
    <ScoreCard side={side} width={cardWidth} height={cardHeight} name={match.names[side]} total={totals[side]}
      small={narrow || tiny} tiebreak={tiebreak} winner={winner} onEdit={() => open({ kind: 'rename', side })} />
  );
  const stepper = (side: Side) => (
    <Stepper side={side} name={match.names[side]} value={match.draft[side]} invalid={message.side === side}
      compact={compact} narrow={narrow} inputRef={side === 0 ? first : second}
      onInput={value => act({ type: 'input', value, side })} onStep={delta => act({ type: 'step', side, delta })}
      onSubmit={() => side === 0 ? second.current?.focus() : act({ type: 'add' })} />
  );

  return (
    <View style={styles.page}>
      <Image style={ui.fill} resizeMode="stretch" source={require('../assets/majlis/table.png')} accessible={false} />
      <KeyboardAvoidingView style={ui.grow} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} contentContainerStyle={[styles.content, {
          paddingTop: safe.top + (tiny ? 4 : compact ? 9 : 16), paddingBottom: safe.bottom,
          paddingHorizontal: padding,
        }]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
          <View style={[ui.rtl, styles.header]}>
            <Brand small={narrow} />
            {!finished && <Action label="مباراة جديدة" icon="new" kind="outline" onPress={() => open({ kind: 'restart' })} />}
          </View>

          <View style={[styles.main, { paddingVertical: tiny ? 4 : 9 }]}>
            <View style={[ui.row, { gap: narrow ? 6 : 12 }]}>
              <Ornament />
              <Text accessibilityRole="header" accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit
                maxFontSizeMultiplier={1.15} style={[ui.text, ui.bold, { fontSize: compact ? 25 : 29,
                  lineHeight: compact ? 37 : 46, flexShrink: 1 }]}>{title}</Text>
              <Ornament flip />
            </View>
            <View style={[ui.rtl, { gap: 7, marginBottom: spacing }]}>
              <Icon name="cup" size={18} />
              <Text style={[ui.text, styles.goal]}>{target}</Text>
            </View>
            {/* Fixed physical sides on both RTL and LTR devices. */}
            <View style={ui.rtl}>
              {card(0)}
              <View style={[styles.vs, { width: gap, height: cardHeight * .62 }]}>
                <View style={styles.rule} />
                <Text allowFontScaling={false} style={styles.letters}>VS</Text>
                <View style={styles.rule} />
              </View>
              {card(1)}
            </View>
            {winner === null ? (
              <>
                <View style={[ui.row, { gap: 16, marginTop: spacing, marginBottom: compact ? 7 : 13 }]}>
                  <View style={ui.line} />
                  <Text style={[ui.text, ui.bold, { fontSize: 17, lineHeight: 26 }]}>نقاط الجولة</Text>
                  <View style={ui.line} />
                </View>
                <View style={[ui.rtl, { gap }]}>{stepper(0)}{stepper(1)}</View>
                {!!message.error && <Text accessibilityRole="alert" style={[ui.text, ui.error]}>{message.error}</Text>}
                <Action label="تسجيل الجولة" icon="plus" kind="primary" height={tiny ? 48 : compact ? 54 : 63}
                  style={{ marginTop: spacing }} onPress={() => act({ type: 'add' })} />
              </>
            ) : (
              <View style={{ marginTop: spacing + 8 }}>
                <View style={[ui.rtl, { gap: 10 }]}>
                  <Icon name="cup" size={29} />
                  <Text accessibilityLiveRegion="polite" style={[ui.text, ui.bold, styles.congrats]}>
                    فاز فريق {match.names[winner]}
                  </Text>
                </View>
                <Text style={[ui.text, { marginTop: 5 }]}>{margin(Math.abs(totals[0] - totals[1]))}</Text>
                <Action label="مباراة جديدة" icon="new" kind="primary" height={compact ? 52 : 63}
                  style={{ marginTop: spacing }} onPress={() => open({ kind: 'restart' })} />
              </View>
            )}

            <View style={[ui.rtl, styles.nav, { marginTop: compact ? 6 : 14 }]}>
              <Action label="سجل الجولات" icon="clock" style={ui.grow} onPress={() => open({ kind: 'history' })} />
              {!finished && <>
                <View style={styles.separator} />
                <Action label="تراجع" icon="undo" disabled={!match.rounds.length} style={ui.grow}
                  onPress={() => open({ kind: 'undo' })} />
              </>}
            </View>
          </View>

          <View style={[ui.rtl, { gap: 6, marginBottom: compact ? 6 : 16 }]}>
            {status === 'saved' && <Icon name="saved" color="#BDD5C9" size={17} />}
            <Text accessibilityLiveRegion="polite" style={[ui.text, styles.saved, status !== 'saved' && ui.error]}>
              {status === 'saved' ? 'تُحفظ المباراة تلقائيًا على هذا الجهاز' :
                status === 'failed' ? 'تعذّر حفظ التغييرات على هذا الجهاز.' : 'تعذّرت الاستعادة. ابدأ مباراة جديدة لتفعيل الحفظ.'}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <Image source={require('../assets/majlis/trim.png')} style={styles.trim} resizeMode="stretch" accessible={false} />
      {!!message.notice && !finished && (
        <View style={[styles.toast, { top: safe.top + 9 }]} pointerEvents="none">
          <Text accessibilityLiveRegion="polite" style={[ui.text, { color: ink }]}>{message.notice}</Text>
        </View>
      )}
      {sheet && <MatchSheet sheet={sheet} match={match} close={() => setSheet(null)} act={act} />}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { direction: 'ltr', flex: 1, backgroundColor: '#052D26' },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'space-between' },
  header: { width: '100%', maxWidth: 1100, justifyContent: 'space-between' },
  main: { width: '100%', maxWidth: 682 },
  goal: { color: gold, fontSize: 15, lineHeight: 24 },
  vs: { alignItems: 'center', justifyContent: 'center', gap: 10 },
  letters: { fontFamily: 'Score', color: gold, fontSize: 14, letterSpacing: -.6, transform: [{ skewX: '-12deg' }] },
  rule: { width: 1, flex: 1, backgroundColor: '#E6C68555' },
  congrats: { fontSize: 25, flexShrink: 1, color: gold },
  nav: { maxWidth: 460, width: '100%', alignSelf: 'center' },
  separator: { width: 1, height: 22, backgroundColor: '#FFFFFF38' },
  saved: { fontSize: 13, lineHeight: 20, color: '#BDD5C9', flexShrink: 1 },
  trim: { width: '100%', height: 12, opacity: .7 },
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '93%', borderRadius: 16, paddingVertical: 10,
    paddingHorizontal: 18, backgroundColor: '#FFF7E4', boxShadow: '0 6px 28px #001A1677' },
});
