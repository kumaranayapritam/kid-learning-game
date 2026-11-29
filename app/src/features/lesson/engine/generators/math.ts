import type { LessonModule } from '../../../../content/schema';
import type { Rng } from '../../../../services/rng';
import { randomInt, shuffle } from '../../../../services/rng';
import type { Question } from '../types';
import { makeQuestionId, numberOptions } from './support';

type CountingModule = Extract<LessonModule, { type: 'counting' }>;
type ArithmeticModule = Extract<LessonModule, { type: 'arithmetic' }>;
type ShapeModule = Extract<LessonModule, { type: 'shape' }>;

function formatCountingVisual(item: string, count: number): string {
  if (count <= 20) {
    return Array.from({ length: count }, () => item).join(' ');
  }
  const tens = Math.floor(count / 10);
  const ones = count % 10;
  const tensPart = Array.from({ length: tens }, () => '🔟').join(' ');
  const onesPart = Array.from({ length: ones }, () => item).join(' ');
  return ones > 0 ? `${tensPart}   ${onesPart}` : tensPart;
}

export function generateCountingBank(module: CountingModule, rng: Rng): Question[] {
  const minCount = module.minCount ?? 1;
  const maxCount = module.maxCount ?? 20;
  const smallPrompts = [
    'Count the objects and choose the number.',
    'How many objects do you see?',
    'Tap the correct count.',
  ];
  const tensPrompts = [
    'Count the tens (🔟 = 10) and ones. Choose the number.',
    'How many in all? (Each 🔟 is 10)',
    'Count the tens and ones to find the number.',
  ];
  const bank: Question[] = [];
  smallPrompts.forEach((smallPrompt, pi) => {
    const tensPrompt = tensPrompts[pi]!;
    module.items.forEach((item, ii) => {
      for (let count = minCount; count <= maxCount; count += 1) {
        bank.push({
          id: makeQuestionId(module.id, pi, ii, count),
          kind: 'mcq',
          prompt: count > 20 ? tensPrompt : smallPrompt,
          visual: formatCountingVisual(item, count),
          answer: String(count),
          options: numberOptions(rng, count, maxCount, count > 20 ? 10 : 4, minCount),
        });
      }
    });
  });
  return bank;
}

function buildArithmeticPairs(module: ArithmeticModule, rng: Rng): Array<[number, number]> {
  if (module.maxAnswer <= 20) {
    const pairs: Array<[number, number]> = [];
    for (let a = module.minValue; a <= module.maxValue; a += 1) {
      for (let b = module.minValue; b <= module.maxValue; b += 1) {
        if (module.operation === 'add' && a + b > module.maxAnswer) continue;
        if (module.operation === 'subtract' && b > a) continue;
        pairs.push([a, b]);
      }
    }
    return pairs;
  }

  // Tiered deterministic pairs across 0..100 so sessions cover 1-digit,
  // 2-digit + 1-digit, full tens, and 2-digit + 2-digit without O(N^2) bloat.
  const seen = new Set<string>();
  const pairs: Array<[number, number]> = [];
  const pushPair = (a: number, b: number) => {
    if (a < module.minValue || a > module.maxValue) return;
    if (b < module.minValue || b > module.maxValue) return;
    if (module.operation === 'add' && a + b > module.maxAnswer) return;
    if (module.operation === 'subtract' && b > a) return;
    const key = `${a},${b}`;
    if (seen.has(key)) return;
    seen.add(key);
    pairs.push([a, b]);
  };

  if (module.operation === 'add') {
    for (let i = 0; i < 30; i += 1) {
      const a = randomInt(rng, 1, 9);
      const b = randomInt(rng, 1, 9);
      pushPair(a, b);
    }
    for (let i = 0; i < 45; i += 1) {
      const a = randomInt(rng, 11, Math.min(98, module.maxValue));
      const b = randomInt(rng, 1, Math.min(9, module.maxAnswer - a));
      pushPair(a, b);
    }
    for (let t1 = 10; t1 <= 90; t1 += 10) {
      for (let t2 = 10; t2 <= 100 - t1; t2 += 10) {
        pushPair(t1, t2);
      }
    }
    for (let i = 0; i < 65; i += 1) {
      const a = randomInt(rng, 11, Math.min(89, module.maxValue));
      const maxB = Math.min(module.maxValue, module.maxAnswer - a);
      if (maxB >= 10) {
        const b = randomInt(rng, 10, maxB);
        pushPair(a, b);
      }
    }
  } else {
    for (let i = 0; i < 30; i += 1) {
      const a = randomInt(rng, 2, 18);
      const b = randomInt(rng, 1, Math.min(9, a));
      pushPair(a, b);
    }
    for (let i = 0; i < 45; i += 1) {
      const a = randomInt(rng, 20, Math.min(99, module.maxValue));
      const b = randomInt(rng, 1, 9);
      pushPair(a, b);
    }
    for (let t1 = 20; t1 <= Math.min(90, module.maxValue); t1 += 10) {
      for (let t2 = 10; t2 <= t1; t2 += 10) {
        pushPair(t1, t2);
      }
    }
    for (let i = 0; i < 65; i += 1) {
      const a = randomInt(rng, 21, Math.min(99, module.maxValue));
      const b = randomInt(rng, 10, a);
      pushPair(a, b);
    }
  }
  return pairs;
}

export function generateArithmeticBank(module: ArithmeticModule, rng: Rng): Question[] {
  const bank: Question[] = [];
  const symbol = module.operation === 'add' ? '+' : '-';
  const prompts =
    module.operation === 'add'
      ? ['Add the numbers.', 'How much in total?', 'Find the sum.']
      : ['Subtract the second number.', 'How many are left?', 'Find the difference.'];

  const pairs = buildArithmeticPairs(module, rng);

  pairs.forEach(([a, b], idx) => {
    const pi = idx % prompts.length;
    const prompt = prompts[pi]!;
    const answer = module.operation === 'add' ? a + b : a - b;
    const item = module.visualItems[idx % module.visualItems.length]!;
    const visual =
      a <= 10 && b <= 10
        ? `${Array.from({ length: a }, () => item).join(' ') || '0'}  ${symbol}  ${Array.from({ length: b }, () => item).join(' ') || '0'}`
        : item;
    bank.push({
      id: makeQuestionId(module.id, pi, a, b),
      kind: 'mcq',
      prompt,
      visual,
      equation: `${a} ${symbol} ${b} = ?`,
      answer: String(answer),
      options: numberOptions(rng, answer, module.maxAnswer, module.maxAnswer > 20 ? 10 : 4),
    });
  });
  return bank;
}

export function generateShapeBank(module: ShapeModule, rng: Rng): Question[] {
  const prompts = [
    'What is this shape?',
    'Find the correct shape name.',
    'Identify this shape.',
    'Which shape is shown?',
  ];
  const shapeNames = module.shapes.map((s) => s.name);
  const bank: Question[] = [];
  prompts.forEach((prompt, pi) => {
    module.shapes.forEach((shape, si) => {
      for (let repeat = 1; repeat <= 6; repeat += 1) {
        bank.push({
          id: makeQuestionId(module.id, pi, si, repeat),
          kind: 'mcq',
          prompt,
          visual: Array.from({ length: repeat }, () => shape.symbol).join(' '),
          answer: shape.name,
          options: shuffle(rng, [...shapeNames]),
        });
      }
    });
  });
  return bank;
}
