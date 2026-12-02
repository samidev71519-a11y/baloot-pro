
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Alert,
} from 'react-native';

const MATCH_STORAGE_KEY = 'baloot-pro/current-match/v1';

type RoundEntry = { round: number; score1: number; score2: number };

type SavedMatch = {
  version: 1;
  captain1: string;
  captain2: string;
  score1: string;
  score2: string;
  total1: number;
  total2: number;
  round: number;
  history: RoundEntry[];
};

function isSavedMatch(value: unknown): value is SavedMatch {
  if (typeof value !== 'object' || value === null) return false;
  const match = value as Partial<SavedMatch>;
  if (
    match.version !== 1 ||
    typeof match.captain1 !== 'string' ||
    typeof match.captain2 !== 'string' ||
    typeof match.score1 !== 'string' ||
    typeof match.score2 !== 'string' ||
    !Number.isSafeInteger(match.total1) ||
    !Number.isSafeInteger(match.total2) ||
    !Number.isSafeInteger(match.round) ||
    (match.round ?? 0) < 1 ||
    !Array.isArray(match.history)
  ) {
    return false;
  }

  return (
    match.history.every(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        Number.isSafeInteger(entry.round) &&
        Number.isSafeInteger(entry.score1) &&
        Number.isSafeInteger(entry.score2) &&
        entry.round > 0 &&
        entry.score1 >= 0 &&
        entry.score2 >= 0,
    ) &&
    match.round === match.history.length + 1 &&
    match.total1 === match.history.reduce((sum, entry) => sum + entry.score1, 0) &&
    match.total2 === match.history.reduce((sum, entry) => sum + entry.score2, 0)
  );
}

export default function HomeScreen() {
  const winningScore = 152;
  const [captain1, setCaptain1] = useState('محمد');
  const [captain2, setCaptain2] = useState('صالح');
  const [score1, setScore1] = useState('');
  const [score2, setScore2] = useState('');
  const [total1, setTotal1] = useState(0);
  const [total2, setTotal2] = useState(0);
  const [round, setRound] = useState(1);
  const [history, setHistory] = useState<RoundEntry[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const restoreMatch = async () => {
      try {
        const savedValue = await AsyncStorage.getItem(MATCH_STORAGE_KEY);
        if (savedValue !== null) {
          const parsed: unknown = JSON.parse(savedValue);
          if (isSavedMatch(parsed)) {
            setCaptain1(parsed.captain1);
            setCaptain2(parsed.captain2);
            setScore1(parsed.score1);
            setScore2(parsed.score2);
            setTotal1(parsed.total1);
            setTotal2(parsed.total2);
            setRound(parsed.round);
            setHistory(parsed.history);
          } else {
            console.warn('Saved Baloot Pro match has an unsupported format.');
            setStorageAvailable(false);
          }
        }
      } catch (error) {
        console.error('Could not restore the saved Baloot Pro match.', error);
        setStorageAvailable(false);
      } finally {
        if (isMounted) setStorageReady(true);
      }
    };

    void restoreMatch();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!storageReady || !storageAvailable) return;

    const savedMatch: SavedMatch = {
      version: 1,
      captain1,
      captain2,
      score1,
      score2,
      total1,
      total2,
      round,
      history,
    };

    void AsyncStorage.setItem(MATCH_STORAGE_KEY, JSON.stringify(savedMatch)).catch(
      (error) => {
        console.error('Could not save the Baloot Pro match.', error);
        setStorageAvailable(false);
      },
    );
  }, [captain1, captain2, score1, score2, total1, total2, round, history, storageReady, storageAvailable]);
  const matchFinished =
    (total1 >= winningScore || total2 >= winningScore) && total1 !== total2;
  const winner =
    matchFinished ? (total1 > total2 ? captain1 : captain2) : null;

  if (!storageReady) {
    return (
      <SafeAreaView style={[styles.safe, styles.loading]}>
        <Text style={styles.sectionHint}>جارٍ استعادة المباراة...</Text>
      </SafeAreaView>
    );
  }

  const addRound = () => {
    if (matchFinished) return;

    if (score1.trim() === '' || score2.trim() === '') {
      Alert.alert('تنبيه', 'أدخل نقاط الفريقين أولاً');
      return;
    }

    const p1 = Number(score1);
    const p2 = Number(score2);

    if (
      !Number.isInteger(p1) ||
      !Number.isInteger(p2) ||
      p1 < 0 ||
      p2 < 0
    ) {
      Alert.alert('تنبيه', 'أدخل نقاطًا صحيحة وغير سالبة');
      return;
    }

    setHistory([...history, { round, score1: p1, score2: p2 }]);
    setTotal1(total1 + p1);
    setTotal2(total2 + p2);
    setRound(round + 1);
    setScore1('');
    setScore2('');
  };

  const resetMatch = () => {
    Alert.alert('إعادة المباراة', 'هل تريد تصفير جميع النتائج؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'تصفير',
        style: 'destructive',
        onPress: () => {
          setTotal1(0);
          setTotal2(0);
          setRound(1);
          setScore1('');
          setScore2('');
          setHistory([]);
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F1E7" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.logoMark}>
            <Text style={styles.logoIcon}>♠</Text>
          </View>
          <Text style={styles.logo}>BALoot PRO</Text>
          <Text style={styles.subtitle}>حاسبة البلوت</Text>
          <View style={styles.roundPill}>
            <Text style={styles.roundText}>الجولة {round}</Text>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>المباراة الحالية</Text>
          <Text style={styles.sectionHint}>أدخل نقاط كل فريق</Text>
        </View>

        <View style={styles.teams}>
          <View style={styles.teamCard}>
            <Text style={styles.teamLabel}>الفريق الأول</Text>
            <TextInput
              style={styles.nameInput}
              value={captain1}
              onChangeText={setCaptain1}
              placeholder="اسم القائد"
              placeholderTextColor="#A9B8AE"
              textAlign="center"
            />
            <Text style={styles.pointsCaption}>مجموع النقاط</Text>
            <Text style={styles.total}>{total1}</Text>
            <View style={styles.cardDivider} />
            <Text style={styles.inputCaption}>نقاط الجولة</Text>
            <TextInput
              style={styles.scoreInput}
              value={score1}
              onChangeText={setScore1}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor="#A9B8AE"
              textAlign="center"
            />
          </View>

          <View style={styles.teamCard}>
            <Text style={styles.teamLabel}>الفريق الثاني</Text>
            <TextInput
              style={styles.nameInput}
              value={captain2}
              onChangeText={setCaptain2}
              placeholder="اسم القائد"
              placeholderTextColor="#A9B8AE"
              textAlign="center"
            />
            <Text style={styles.pointsCaption}>مجموع النقاط</Text>
            <Text style={styles.total}>{total2}</Text>
            <View style={styles.cardDivider} />
            <Text style={styles.inputCaption}>نقاط الجولة</Text>
            <TextInput
              style={styles.scoreInput}
              value={score2}
              onChangeText={setScore2}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor="#A9B8AE"
              textAlign="center"
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.addButton, matchFinished && styles.addButtonDisabled]}
          onPress={addRound}
          activeOpacity={0.85}
          disabled={matchFinished}
        >
          <Text style={styles.addButtonText}>
            {matchFinished ? 'انتهت المباراة' : 'احتساب الجولة'}
          </Text>
        </TouchableOpacity>

        <View style={styles.resultCard}>
          <Text style={styles.resultTitle}>نتيجة المباراة</Text>
          <Text style={styles.resultValue}>
            {winner
              ? `الفائز: ${winner}`
              : total1 >= winningScore && total1 === total2
              ? 'تعادل عند حد الفوز، أضف جولة أخرى'
              : total1 > total2
              ? `المتقدم: ${captain1}`
              : total2 > total1
              ? `المتقدم: ${captain2}`
              : 'تعادل'}
          </Text>
          <View style={styles.resultScores}>
            <Text style={styles.resultScore}>{total1}</Text>
            <Text style={styles.resultSeparator}>-</Text>
            <Text style={styles.resultScore}>{total2}</Text>
          </View>
        </View>

        {history.length > 0 && (
          <View style={styles.historyCard}>
            <Text style={styles.sectionTitle}>سجل الجولات</Text>
            <View style={styles.historyHeader}>
              <Text style={styles.historyText}>الجولة</Text>
              <Text style={styles.historyText}>{captain1}</Text>
              <Text style={styles.historyText}>{captain2}</Text>
            </View>
            {history.slice().reverse().map((item) => (
              <View style={styles.historyRow} key={item.round}>
                <Text style={styles.historyText}>{item.round}</Text>
                <Text style={styles.historyText}>{item.score1}</Text>
                <Text style={styles.historyText}>{item.score2}</Text>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity style={styles.resetButton} onPress={resetMatch}>
          <Text style={styles.resetText}>إعادة ضبط المباراة</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>صُمّم لعشاق البلوت ♠</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F5F1E7',
  },
  container: {
    padding: 18,
    paddingBottom: 35,
  },
  loading: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 28,
  },
  logoMark: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#075B3D',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },
  logoIcon: {
    color: '#E5C982',
    fontSize: 27,
  },
  logo: {
    color: '#075B3D',
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: 1,
  },
  subtitle: {
    color: '#7B806F',
    fontSize: 14,
    marginTop: 4,
  },
  roundPill: {
    backgroundColor: '#E8E1D0',
    paddingHorizontal: 22,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 15,
  },
  roundText: {
    color: '#075B3D',
    fontWeight: 'bold',
    fontSize: 14,
  },
  sectionHeading: {
    marginBottom: 14,
  },
  sectionTitle: {
    color: '#174C38',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  sectionHint: {
    color: '#8B8B7D',
    textAlign: 'center',
    fontSize: 13,
    marginTop: 4,
  },
  teams: {
    flexDirection: 'row-reverse',
    gap: 10,
  },
  teamCard: {
    flex: 1,
    backgroundColor: '#075B3D',
    borderRadius: 18,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D5C18D',
  },
  teamLabel: {
    color: '#E8D5A5',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  nameInput: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    color: '#174C38',
    fontSize: 16,
    fontWeight: 'bold',
    paddingVertical: 10,
    marginBottom: 16,
  },
  pointsCaption: {
    color: '#D1DED5',
    fontSize: 12,
  },
  total: {
    color: '#F2D58F',
    fontSize: 36,
    fontWeight: '900',
    marginVertical: 3,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#57816B',
    width: '100%',
    marginVertical: 12,
  },
  inputCaption: {
    color: '#FFFFFF',
    fontSize: 13,
    marginBottom: 8,
  },
  scoreInput: {
    width: '100%',
    backgroundColor: '#F5F1E7',
    borderRadius: 10,
    color: '#075B3D',
    fontSize: 25,
    fontWeight: 'bold',
    paddingVertical: 9,
  },
  addButton: {
    backgroundColor: '#075B3D',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
    elevation: 2,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },
  addButtonDisabled: {
    opacity: 0.55,
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginTop: 17,
    borderWidth: 1,
    borderColor: '#E4DDCC',
    alignItems: 'center',
  },
  resultTitle: {
    color: '#7D806F',
    fontSize: 14,
  },
  resultValue: {
    color: '#075B3D',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 7,
  },
  resultScores: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginTop: 8,
  },
  resultScore: {
    color: '#174C38',
    fontSize: 27,
    fontWeight: '900',
  },
  resultSeparator: {
    color: '#B9A36D',
    fontSize: 22,
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginTop: 18,
    borderWidth: 1,
    borderColor: '#E4DDCC',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: '#E8E1D0',
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderColor: '#F0ECE3',
  },
  historyText: {
    color: '#315B45',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  resetButton: {
    alignItems: 'center',
    padding: 14,
    marginTop: 12,
  },
  resetText: {
    color: '#A15D4C',
    fontSize: 14,
    fontWeight: 'bold',
  },
  footer: {
    color: '#999482',
    textAlign: 'center',
    fontSize: 12,
    marginTop: 12,
  },
});
