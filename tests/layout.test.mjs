import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreMetrics } from '../src/layout.ts';

test('one to three digits fit on six portrait phones with varying safe areas', () => {
  for (const [w, h] of [[320,568],[360,740],[375,667],[390,844],[412,915],[430,932]]) {
    const gap = w < 370 ? 28 : w * 0.088;
    const cardWidth = (w - (w < 370 ? 20 : 32) - gap) / 2;
    for (const inset of [0,36,72,93]) {
      const available = h - inset;
      const cardHeight = available < 610 ? 190 : Math.min(312, Math.max(204, Math.min(w * 0.62, available * 0.341)));
      const room = cardHeight - 4 - cardHeight * 0.152 - 23 - 44 - 5 - cardHeight * 0.03 - 22;
      for (const score of [0, 88, 123, 152, 888]) {
        const { fontSize, lineHeight } = scoreMetrics(cardWidth, cardHeight, score);
        assert.ok(lineHeight <= room, 'score touches progress bar at ' + w);
        assert.ok(fontSize * 0.704 * String(score).length + 3 < cardWidth * 0.9, 'score spans card at ' + w);
        assert.ok(fontSize >= 48, 'score too small at ' + w);
      }
    }
  }
});
