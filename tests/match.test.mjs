import { test } from 'node:test';
import assert from 'node:assert/strict';
import { board, newMatch, play, restore } from '../src/match.ts';

const input = (match, side, value) => play(match, { type: 'input', side, value: String(value) }).match;
const move = (match, type) => play(match, { type }).match;
const add = (match, a, b) => move(input(input(match, 0, a), 1, b), 'add');
const reload = match => restore(JSON.stringify(match));

test('teams keep their scores, including Arabic and Persian digits and explicit zero', () => {
  let match = add(newMatch(), '٢٦', '۰');
  match = add(match, 12, 19);
  const state = board(match);
  assert.deepEqual(state.totals, [38, 19]);
  assert.deepEqual(state.history.map(row => row.leader), [0, 1]);
  assert.deepEqual(state.history[0].totals, [26, 0]);
  assert.equal(state.round, 3);
  assert.equal(state.winner, null);
});

test('a win freezes every action except restart, including after a reload', () => {
  const end = reload(add(add(newMatch(), 128, 74), 24, 20));
  assert.equal(board(end).winner, 0);
  assert.equal(board(end).round, 2);
  assert.equal(add(end, 0, 150), end);
  assert.equal(move(end, 'undo'), end);
  assert.equal(play(end, {type:'step', side:0, delta:1}).match, end);
  assert.equal(play(end, {type:'rename', side:0, name:'جديد'}).match, end);
  assert.deepEqual(move(end, 'restart'), newMatch(end.names));
});

test('a tie at 152 and above stays open until the next lead', () => {
  const tied = reload(add(newMatch(), 152, 152));
  assert.equal(board(tied).tiebreak, true);
  const again = add(tied, 5, 5);
  assert.equal(board(again).winner, null);
  assert.equal(board(again).round, 3);
  assert.equal(board(add(again, 5, 7)).winner, 1);
  assert.equal(board(add(newMatch(), 158, 155)).winner, 0);
});

test('stepper never goes below zero and saves both unfinished fields', () => {
  const plus = play(newMatch(), { type: 'step', side: 1, delta: 1 }).match;
  const minus = play(plus, { type: 'step', side: 0, delta: -1 }).match;
  assert.deepEqual(reload(minus).draft, ['0', '1']);
  assert.equal(board(move(minus, 'add')).round, 2);
});

test('renaming a captain preserves older names, undo restores the last inputs only', () => {
  const m = add(newMatch(), 18, 7);
  const next = play(m, { type: 'rename', side: 0, name: '  سعد  ' }).match;
  const after = reload(add(next, 30, 8));
  assert.equal(after.rounds[0].names[0], 'محمد');
  assert.equal(after.rounds[1].names[0], 'سعد');
  const undone = move(after, 'undo');
  assert.deepEqual(undone.draft, ['30','8']);
  assert.deepEqual(undone.names, ['سعد','صالح']);
  assert.deepEqual(board(undone).totals, [18, 7]);
  assert.deepEqual(move(undone, 'add'), after);
  assert.equal(play(undone, {type:'rename', side:1, name:'  '}).match, undone);
});

test('bad scores, overflows, and a second submit without input cannot append a round', () => {
  const m = add(newMatch(), 4, 8);
  assert.equal(move(m, 'add'), m);
  for (const text of ['', ' ', '-2', '1.4', '3e2', 'ح', '١٫٤', '9007199254740991']) {
    const draft = input(input(m, 0, 0), 1, text);
    const result = play(draft, {type: 'add'});
    assert.equal(result.match, draft);
    assert.equal(result.side, 1);
    assert.ok(result.error);
  }
});

const legacy = {
  version:1, captain1:'سعد', captain2:'صالح', score1:'١١', score2:'',
  total1:30, total2:32, round:3,
  history:[{round:1,score1:18,score2:10},{round:2,score1:12,score2:22}],
};

test('migrates version 1 without losing the round, names, totals or draft', () => {
  const m = reload(legacy);
  assert.deepEqual(board(m).totals, [30, 32]);
  assert.equal(board(m).round, 3);
  assert.deepEqual(m.names, ['سعد','صالح']);
  assert.deepEqual(m.rounds[0].names, m.names);
  assert.deepEqual(m.draft, ['11','']);
  assert.deepEqual(reload(m), m);
  assert.deepEqual(restore(null), newMatch());
});

test('reject corrupt data and impossible post-win rounds', () => {
  const win = add(newMatch(), 152, 0);
  assert.throws(() => restore('{'));
  for (const bad of [{...legacy, total2:33}, {...legacy, round:2}, {...legacy, history:[null,null]},
    {...win, names:['','x']}, {...win, rounds:[...win.rounds, ...win.rounds]}, {...win, rounds:[null]},
    {...win, rounds:[{points:[0,-1],names:win.names}]}]) assert.throws(() => reload(bad));
});

test('1000 reproducible matches agree with independent round-by-round totals', () => {
  let seed = 17;
  const next = () => (seed = 48271 * seed % 2147483647) % 37;
  for (let n=0; n<1000; n++) {
    let a=0, b=0, rounds=0;
    let m = newMatch();
    while ((a<152 && b<152) || a===b) {
      const da=next(), db=next();
      a+=da; b+=db; rounds++;
      m = add(m, da, db);
      assert.deepEqual(board(m).totals, [a,b]);
    }
    const end=board(reload(m));
    assert.equal(end.winner, a>b ? 0:1);
    assert.equal(end.round, rounds);
    assert.equal(add(m,1,2), m);
  }
});
