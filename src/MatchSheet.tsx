import { useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet,
  Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { board, teams, type Match, type Move, type Side } from './match';
import { Action, cream, gold, Icon, ink, ui } from './ui';

export type Sheet = { kind: 'rename'; side: Side } | { kind: 'history' | 'undo' | 'restart' };

type Entry = ReturnType<typeof board>['history'][number];
function HistoryRow({ entry }: { entry: Entry }) {
  return (
    <View style={styles.entry}>
      <Text style={[ui.text, styles.right, { color: gold }]}>
        الجولة {entry.number} · {entry.leader === null ? 'تعادل' : 'فاز فريق ' + entry.names[entry.leader]}
      </Text>
      <View style={[ui.rtl, { gap: 10, marginVertical: 8 }]}>
        {([0, 1] as const).map(side => {
          const leading = entry.leader === side;
          const color = leading ? ink : cream;
          return (
            <View key={side} style={[ui.rtl, ui.grow, styles.historyTeam, leading && { backgroundColor: '#F8DFAA' }]}>
              <Text style={[ui.text, styles.right, ui.grow, { color }]}>{entry.names[side]}</Text>
              <Text style={{ fontFamily: 'Score', fontSize: 18, color }} numberOfLines={1} adjustsFontSizeToFit>
                {entry.points[side]}
              </Text>
            </View>
          );
        })}
      </View>
      <Text style={[ui.text, styles.right, { fontSize: 14, color: '#D6E7DC' }]}>
        المجموع بعد الجولة {entry.totals[0]} مقابل {entry.totals[1]}
      </Text>
    </View>
  );
}

export function MatchSheet({ sheet, match, close, act }: {
  sheet: Sheet; match: Match; close: () => void; act: (move: Move) => void;
}) {
  const [name, setName] = useState(sheet.kind === 'rename' ? match.names[sheet.side] : '');
  const [invalid, setInvalid] = useState(false);
  const { height } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const restart = sheet.kind === 'restart';
  const title = sheet.kind === 'rename' ? 'تعديل قائد ' + teams[sheet.side] :
    sheet.kind === 'history' ? 'سجل الجولات' : restart ? 'مباراة جديدة' :
      'التراجع عن الجولة ' + match.rounds.length;
  function saveName() {
    if (sheet.kind !== 'rename') return;
    if (!name.trim()) return setInvalid(true);
    act({ type: 'rename', side: sheet.side, name });
  }
  return (
    <Modal transparent visible animationType="fade" onRequestClose={close} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <Pressable onPress={close} style={StyleSheet.absoluteFill} accessible={false} />
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: 24 + safe.bottom, maxHeight: height * .88 }]}>
          <View style={[ui.rtl, { justifyContent: 'space-between', marginBottom: 16 }]}>
            <Text accessibilityRole="header" style={[ui.text, ui.bold, { fontSize: 20 }]}>{title}</Text>
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="إغلاق" style={[ui.hit, styles.close]}>
              <Icon name="close" size={24} color={cream} />
            </Pressable>
          </View>
          {sheet.kind === 'rename' ? (
            <>
              <Text style={[ui.text, styles.right]}>اسم القائد</Text>
              <TextInput accessibilityLabel="اسم القائد" autoFocus selectTextOnFocus value={name}
                maxLength={32} style={styles.name} enterKeyHint="done" onSubmitEditing={saveName}
                onChangeText={v => { setInvalid(false); setName(v); }} />
              {invalid && <Text accessibilityRole="alert" style={[ui.text, ui.error]}>اكتب اسم القائد أولًا</Text>}
              <Action label="حفظ الاسم" icon="tick" kind="primary" onPress={saveName} style={{ marginTop: 18 }} />
            </>
          ) : sheet.kind === 'history' ? (
            <FlatList data={board(match).history.reverse()} style={{ flexGrow: 0, flexShrink: 1 }}
              keyExtractor={row => String(row.number)} renderItem={({ item }) => <HistoryRow entry={item} />}
              ListEmptyComponent={<Text style={[ui.text, styles.right]}>سجّل الجولة الأولى لتظهر نقاط الفريقين هنا.</Text>} />
          ) : (
            <>
              <Text style={[ui.text, styles.right, { lineHeight: 30 }]}>
                {restart ? 'سيُمسح سجل المباراة الحالية وتعود النقاط إلى الصفر مع الاحتفاظ بأسماء القادة.' :
                  'ستُخصم نقاط الجولة الأخيرة من المجموع وتعود إلى حقول الإدخال لتعديلها' +
                  (match.draft.some(Boolean) ? ' وستحلّ محل النقاط غير المسجّلة.' : '.')}
              </Text>
              <View style={[ui.rtl, { gap: 12, marginTop: 20 }]}>
                <Action kind="primary" label={restart ? 'ابدأ من جديد' : 'تراجع'} style={{ flex: 1.6 }}
                  onPress={() => act({ type: restart ? 'restart' : 'undo' })} />
                <Action kind="outline" label="إلغاء" style={{ flex: 1, minHeight: 50 }} onPress={close} />
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { direction: 'ltr', flex: 1, alignItems: 'center', justifyContent: 'flex-end', backgroundColor: '#001912CA' },
  sheet: { backgroundColor: '#063F34', width: '100%', maxWidth: 520, borderWidth: 1,
    borderColor: '#F1D9A853', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  close: { borderRadius: 22, backgroundColor: '#FFFFFF10' },
  right: { textAlign: 'right' },
  name: { color: '#142F2A', backgroundColor: '#FFF9ED', height: 56, paddingHorizontal: 12, paddingVertical: 0,
    fontFamily: 'Arabic', fontSize: 19, textAlign: 'right', borderRadius: 12, marginTop: 8 },
  entry: { borderTopColor: '#FFFFFF24', borderTopWidth: 1, paddingVertical: 14 },
  historyTeam: { padding: 10, justifyContent: 'space-between', gap: 4, backgroundColor: '#FFFFFF0D', borderRadius: 10 },
});
