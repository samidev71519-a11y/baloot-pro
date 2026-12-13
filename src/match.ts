export const TARGET = 152;
export const MATCH_KEY = 'baloot-pro/current-match/v2';
export const LEGACY_KEY = 'baloot-pro/current-match/v1';
export const teams = ['الفريق الأول', 'الفريق الثاني'] as const;
export type Side = 0 | 1;
type Pair<T> = readonly [T, T];
export type Round = { names: Pair<string>; points: Pair<number> };
export type Match = {
  version: 2;
  names: Pair<string>;
  draft: Pair<string>;
  rounds: readonly Round[];
};

export function newMatch(names: Pair<string> = ['محمد', 'صالح']): Match {
  return { version: 2, names, draft: ['', ''], rounds: [] };
}

function replace<T>(pair: Pair<T>, side: Side, value: T): Pair<T> {
  return side === 0 ? [value, pair[1]] : [pair[0], value];
}

export function digits(text: string) {
  return text.replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) & 15));
}

function points(raw: string) {
  const normalized = digits(raw.trim());
  const n = Number(normalized);
  return /^\d+$/.test(normalized) && Number.isSafeInteger(n) ? n : null;
}

export function leader([a, b]: Pair<number>): Side | null {
  return a === b ? null : a > b ? 0 : 1;
}

function winner(totals: Pair<number>) {
  return Math.max(...totals) >= TARGET ? leader(totals) : null;
}

// History is the only source of truth for the totals and round number.
export function board(match: Match) {
  let totals: Pair<number> = [0, 0];
  const history = match.rounds.map(({ names, points }, index) => {
    totals = [totals[0] + points[0], totals[1] + points[1]];
    return { names, points, number: index + 1, leader: leader(points), totals };
  });
  const won = winner(totals);
  return {
    history, totals, winner: won, round: history.length + Number(won === null),
    tiebreak: won === null && totals[0] >= TARGET,
  };
}

export type Move =
  | { type: 'rename'; side: Side; name: string }
  | { type: 'input'; side: Side; value: string }
  | { type: 'step'; side: Side; delta: 1 | -1 }
  | { type: 'add' | 'undo' | 'restart' };

export type Result = { match: Match; error?: string; side?: Side; notice?: string };
export function play(match: Match, move: Move): Result {
  if (move.type === 'restart') return { match: newMatch(match.names), notice: 'بدأت مباراة جديدة' };
  const { totals, winner: won, round } = board(match);
  if (won !== null) return { match };
  switch (move.type) {
    case 'rename': {
      const name = move.name.trim();
      return name ? { match: { ...match, names: replace(match.names, move.side, name) } } : { match };
    }
    case 'input':
      return { match: { ...match, draft: replace(match.draft, move.side, digits(move.value)) } };
    case 'step': {
      const n = Math.max(0, (points(match.draft[move.side]) ?? 0) + move.delta);
      if (!Number.isSafeInteger(n)) return { match, side: move.side, error: 'الرقم كبير جدًا. راجع النقاط.' };
      return { match: { ...match, draft: replace(match.draft, move.side, String(n)) } };
    }
    case 'undo': {
      const last = match.rounds[match.rounds.length - 1];
      if (!last) return { match };
      return {
        match: { ...match, rounds: match.rounds.slice(0, -1), draft: [String(last.points[0]), String(last.points[1])] },
        notice: 'أُعيدت نقاط الجولة للتعديل',
      };
    }
    case 'add': {
      const scores: [number, number] = [0, 0];
      for (const side of [0, 1] as const) {
        const raw = match.draft[side];
        const n = points(raw);
        if (!raw.trim()) return { match, side, error: 'أدخل نقاط ' + teams[side] + '، ولو كانت صفرًا.' };
        if (n === null) return { match, side, error: 'اكتب عددًا صحيحًا من صفر فما فوق.' };
        if (!Number.isSafeInteger(totals[side] + n)) return { match, side, error: 'الرقم كبير جدًا. راجع النقاط.' };
        scores[side] = n;
      }
      const best = leader(scores);
      const notice = best === null ? 'تعادل الفريقان في الجولة ' + round :
        'فاز فريق ' + match.names[best] + ' بالجولة ' + round;
      return {
        match: { ...match, rounds: [...match.rounds, { names: match.names, points: scores }], draft: ['', ''] },
        notice,
      };
    }
  }
}

const pair = (v: unknown): v is [unknown, unknown] => Array.isArray(v) && v.length === 2;
function strings(v: unknown): v is Pair<string> {
  return pair(v) && v.every(s => typeof s === 'string');
}
function names(v: unknown): v is Pair<string> {
  return strings(v) && v.every(s => !!s.trim());
}
function scores(v: unknown): v is Pair<number> {
  return pair(v) && v.every(n => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0);
}

function migrate(value: Record<string, unknown>): Match {
  const { captain1, captain2, score1, score2, history } = value;
  if (typeof captain1 !== 'string' || typeof captain2 !== 'string' ||
      typeof score1 !== 'string' || typeof score2 !== 'string' || !Array.isArray(history) ||
      value.round !== history.length + 1) throw new Error('Invalid legacy match');
  // Version 1 stored only the current captains, not a pair for each round.
  const current = newMatch([captain1.trim() || 'محمد', captain2.trim() || 'صالح']);
  const rounds = history.map((row, index) => {
    const points = [row?.score1, row?.score2];
    if (row?.round !== index + 1 || !scores(points)) throw new Error('Invalid legacy round');
    return { names: current.names, points };
  });
  const match: Match = { ...current, draft: [digits(score1), digits(score2)], rounds };
  const { totals } = board(match);
  if (totals[0] !== value.total1 || totals[1] !== value.total2) throw new Error('Mismatched totals');
  return match;
}

export function restore(raw: string | null): Match {
  if (raw === null) return newMatch();
  const parsed = JSON.parse(raw);
  const match = parsed?.version === 1 ? migrate(parsed) : parsed;
  if (match?.version !== 2 || !names(match.names) || !strings(match.draft) || !Array.isArray(match.rounds)) {
    throw new Error('Invalid saved match');
  }
  let totals: Pair<number> = [0, 0];
  for (const row of match.rounds) {
    if (winner(totals) !== null || !names(row?.names) || !scores(row.points)) throw new Error('Invalid saved round');
    totals = [totals[0] + row.points[0], totals[1] + row.points[1]];
    if (!scores(totals)) throw new Error('Invalid totals');
  }
  return match;
}
