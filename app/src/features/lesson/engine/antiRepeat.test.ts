import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../../services/rng';
import {
  MAX_HISTORY_PER_MODULE,
  getContentKey,
  hashKey,
  pickQuestionsForSession,
} from './antiRepeat';
import type { Question } from './types';

function mcq(id: string, visual: string, answer: string, procedural = false): Question {
  return {
    id,
    kind: 'mcq',
    prompt: 'p',
    visual,
    answer,
    options: [answer, 'x'],
    ...(procedural ? { procedural: true } : {}),
  };
}

describe('getContentKey', () => {
  it('prefers an explicit dedupeKey (authored MCQs with decorative visuals)', () => {
    expect(getContentKey({ ...mcq('a', '⚡', '7'), dedupeKey: '3 + 4 = ?||7' })).toBe(
      '3 + 4 = ?||7',
    );
  });

  it('prefers equation over visual and joins array answers', () => {
    expect(getContentKey({ ...mcq('a', '🍎', '3'), equation: '1 + 2 = ?' })).toBe('1 + 2 = ?||3');
    expect(getContentKey(mcq('a', '🍎', '3'))).toBe('🍎||3');
    expect(
      getContentKey({
        id: 'd',
        kind: 'drag',
        prompt: 'p',
        visual: '🐘',
        answer: ['ಆ', 'ನೆ'],
        answerText: 'ಆನೆ',
        bank: [],
      }),
    ).toBe('🐘||ಆನೆ');
  });
});

describe('hashKey', () => {
  it('is stable and short', () => {
    expect(hashKey('3 + 4 = ?||7')).toBe(hashKey('3 + 4 = ?||7'));
    expect(hashKey('3 + 4 = ?||7')).not.toBe(hashKey('3 + 5 = ?||8'));
    expect(hashKey('a very long question text '.repeat(20)).length).toBeLessThanOrEqual(7);
  });
});

describe('pickQuestionsForSession', () => {
  const bank = Array.from({ length: 10 }, (_, i) => mcq(`q${i}`, `v${i}`, String(i)));
  const keysOf = (qs: Question[]) => new Set(qs.map(getContentKey));

  it('never repeats content within a session', () => {
    const picks = pickQuestionsForSession(bank, [], 5, mulberry32(1));
    expect(keysOf(picks).size).toBe(5);
  });

  it('avoids content seen in earlier sessions', () => {
    const history: string[] = [];
    const first = keysOf(pickQuestionsForSession(bank, history, 5, mulberry32(1)));
    const second = pickQuestionsForSession(bank, history, 5, mulberry32(2));
    for (const q of second) expect(first.has(getContentKey(q))).toBe(false);
  });

  it('when everything is seen, brings back the least-recently-seen (no hard reset)', () => {
    const history: string[] = [];
    const first = keysOf(pickQuestionsForSession(bank, history, 5, mulberry32(1)));
    const second = keysOf(pickQuestionsForSession(bank, history, 5, mulberry32(2)));
    const third = pickQuestionsForSession(bank, history, 5, mulberry32(3));
    expect(third).toHaveLength(5);
    // The just-played second session must not come straight back.
    for (const q of third) {
      expect(second.has(getContentKey(q))).toBe(false);
      expect(first.has(getContentKey(q))).toBe(true);
    }
  });

  it('records picks as hashes, newest last, capped in size', () => {
    const big = Array.from({ length: 500 }, (_, i) => mcq(`q${i}`, `v${i}`, String(i)));
    const history: string[] = [];
    for (let s = 0; s < 40; s += 1) pickQuestionsForSession(big, history, 10, mulberry32(s));
    expect(history.length).toBe(MAX_HISTORY_PER_MODULE);
    expect(new Set(history).size).toBe(history.length);
  });

  it('collapses duplicate content to one representative', () => {
    const dupBank = [mcq('a', 'same', '1'), mcq('b', 'same', '1'), mcq('c', 'other', '2')];
    const picks = pickQuestionsForSession(dupBank, [], 2, mulberry32(1));
    expect(keysOf(picks).size).toBe(2);
  });

  it('keeps authored questions in rotation next to endless generated ones', () => {
    const authored = Array.from({ length: 20 }, (_, i) => mcq(`a${i}`, `a${i}`, `A${i}`));
    const history: string[] = [];
    for (let s = 0; s < 6; s += 1) {
      const generated = Array.from({ length: 60 }, (_, i) =>
        mcq(`g${s}-${i}`, `g${s}-${i}`, `G${s}-${i}`, true),
      );
      const picks = pickQuestionsForSession(
        [...authored, ...generated],
        history,
        10,
        mulberry32(s),
      );
      expect(picks).toHaveLength(10);
      expect(picks.filter((q) => !q.procedural)).toHaveLength(5);
    }
  });

  it('avoids the same answer twice in a row when possible', () => {
    const sameAnswers = Array.from({ length: 10 }, (_, i) =>
      mcq(`q${i}`, `v${i}`, i % 2 ? 'A' : 'B'),
    );
    for (let seed = 0; seed < 20; seed += 1) {
      const picks = pickQuestionsForSession(sameAnswers, [], 10, mulberry32(seed));
      for (let i = 1; i < picks.length; i += 1) {
        expect(picks[i]!.answer).not.toBe(picks[i - 1]!.answer);
      }
    }
  });
});
