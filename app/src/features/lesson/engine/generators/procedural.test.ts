import { describe, expect, it } from 'vitest';
import { LESSON_SUBJECTS } from '../../../../content';
import { mulberry32 } from '../../../../services/rng';
import {
  PROCEDURAL_GENERATORS,
  generateProceduralItems,
  numberToWords,
  proceduralKey,
} from './procedural';

const RUNS = 400;

describe('numberToWords', () => {
  it('writes CBSE-style number names', () => {
    expect(numberToWords(7)).toBe('seven');
    expect(numberToWords(13)).toBe('thirteen');
    expect(numberToWords(40)).toBe('forty');
    expect(numberToWords(42)).toBe('forty-two');
    expect(numberToWords(99)).toBe('ninety-nine');
    expect(numberToWords(100)).toBe('one hundred');
  });
});

describe.each(Object.entries(PROCEDURAL_GENERATORS))('generator %s', (_name, gen) => {
  it('always produces a well-formed question', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < RUNS; i += 1) {
      const item = gen(rng);
      expect(item.question.length).toBeGreaterThan(0);
      expect(item.options.length).toBeGreaterThanOrEqual(2);
      expect(new Set(item.options).size, item.question).toBe(item.options.length);
      expect(
        item.options.filter((o) => o === item.answer),
        item.question,
      ).toHaveLength(1);
      expect(item.question).not.toMatch(/undefined|NaN/);
      expect(item.visual).not.toMatch(/undefined|NaN/);
      // CBSE Class 1 range: no numbers beyond 100 in the question or answer.
      for (const n of `${item.question} ${item.answer}`.match(/\d+/g) ?? []) {
        expect(Number(n), item.question).toBeLessThanOrEqual(100);
      }
    }
  });

  it('is varied (not the same few questions)', () => {
    const rng = mulberry32(7);
    const distinct = new Set(Array.from({ length: 100 }, () => proceduralKey(gen(rng))));
    expect(distinct.size).toBeGreaterThanOrEqual(20);
  });
});

describe('arithmetic answers are correct', () => {
  const eq = /^(?:Make \d+: )?(\d+|___) ([+-]) (\d+|___)(?: \+ (\d+))? = (\?|\d+|___)$/;

  it.each(['quickAdd', 'quickSub', 'add2digit', 'sub2digit', 'addThree', 'numberBonds'])(
    '%s',
    (name) => {
      const rng = mulberry32(3);
      for (let i = 0; i < RUNS; i += 1) {
        const item = PROCEDURAL_GENERATORS[name]!(rng);
        const m = item.question.match(eq);
        expect(m, item.question).not.toBeNull();
        const [, a, op, b, c, r] = m!;
        const ans = Number(item.answer);
        const val = (s: string) => (s === '___' ? ans : Number(s));
        if (r === '?') {
          const total = op === '+' ? val(a!) + val(b!) + (c ? Number(c) : 0) : val(a!) - val(b!);
          expect(total, item.question).toBe(ans);
        } else {
          expect(val(a!) + val(b!), item.question).toBe(Number(r));
        }
        expect(ans).toBeGreaterThanOrEqual(0);
      }
    },
  );

  it('compare picks the right sign', () => {
    const rng = mulberry32(5);
    for (let i = 0; i < RUNS; i += 1) {
      const item = PROCEDURAL_GENERATORS.compare!(rng);
      const [a, b] = item.question.match(/\d+/g)!.map(Number) as [number, number];
      expect(item.answer).toBe(a > b ? '>' : a < b ? '<' : '=');
    }
  });

  it('place value, before/after and one-more/less are correct', () => {
    const rng = mulberry32(9);
    for (let i = 0; i < RUNS; i += 1) {
      const pv = PROCEDURAL_GENERATORS.placeValue!(rng);
      const n = Number(pv.question.match(/\d+/)![0]);
      if (pv.question.includes('TENS')) expect(Number(pv.answer)).toBe(Math.floor(n / 10));
      else if (pv.question.includes('ONES')) expect(Number(pv.answer)).toBe(n % 10);
      else {
        const [t, o] = pv.question.match(/\d+/g)!.map(Number) as [number, number];
        expect(Number(pv.answer)).toBe(t * 10 + o);
      }

      const ba = PROCEDURAL_GENERATORS.beforeAfterBetween!(rng);
      const k = Number(ba.question.match(/\d+/)![0]);
      const want = ba.question.includes('AFTER')
        ? k + 1
        : ba.question.includes('BEFORE')
          ? k - 1
          : k + 1;
      expect(Number(ba.answer), ba.question).toBe(want);

      const ml = PROCEDURAL_GENERATORS.oneMoreLess!(rng);
      const [step, base] = ml.question.match(/\d+/g)!.map(Number) as [number, number];
      expect(Number(ml.answer), ml.question).toBe(
        ml.question.includes('more') ? base + step : base - step,
      );
    }
  });
});

describe('content wiring', () => {
  it('every module generator name exists', () => {
    for (const subject of LESSON_SUBJECTS) {
      for (const module of subject.modules) {
        if (module.type !== 'scienceMcq' || !module.generators) continue;
        for (const name of module.generators) {
          expect(PROCEDURAL_GENERATORS[name], `${module.id} → ${name}`).toBeDefined();
        }
      }
    }
  });

  it('every math and mental-math number topic has generators', () => {
    const numberTopics = LESSON_SUBJECTS.filter((s) => s.id === 'math' || s.id === 'mental_math')
      .flatMap((s) => s.modules)
      .filter(
        (m) => m.type === 'scienceMcq' && !m.id.startsWith('sci_') && m.id !== 'math_spatial_3d',
      );
    for (const m of numberTopics) {
      expect(m.type === 'scienceMcq' && m.generators?.length, m.id).toBeTruthy();
    }
  });

  it('generateProceduralItems returns unique items and skips excluded questions', () => {
    const items = generateProceduralItems(['compare', 'evenOdd'], mulberry32(1), 60);
    expect(items.length).toBe(60);
    expect(new Set(items.map(proceduralKey)).size).toBe(60);
    const exclude = new Set(items.map((i) => i.question));
    const again = generateProceduralItems(['compare', 'evenOdd'], mulberry32(1), 60, exclude);
    for (const i of again) expect(exclude.has(i.question)).toBe(false);
  });
});
