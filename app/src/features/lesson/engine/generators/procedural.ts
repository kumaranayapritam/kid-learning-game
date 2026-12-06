import type { Rng } from '../../../../services/rng';
import { pickRandom, randomInt, shuffle } from '../../../../services/rng';
import { EVS_GENERATORS } from './evsGenerators';
import { finalize, type Gen, type GeneratedItem } from './genKit';
import { LANGUAGE_GENERATORS } from './languageGenerators';

export type { GeneratedItem } from './genKit';

/**
 * Procedural question generators. Maths topics (numbers to 100) live in
 * this file; English/Hindi/Kannada ones in `languageGenerators`, and
 * EVS/GK/computer ones in `evsGenerators`.
 *
 * Authored MCQ modules list generator names in their JSON (`generators`);
 * every session then mixes the authored items with freshly generated ones,
 * so topics effectively never run out of new questions.
 *
 * Every generator computes its answer and builds options that always
 * contain the answer exactly once (see `finalize`).
 */

// ── helpers ──────────────────────────────────────────────────────────────────

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** 0–100 in words, CBSE style: 42 → "forty-two", 100 → "one hundred". */
export function numberToWords(n: number): string {
  if (n === 100) return 'one hundred';
  if (n < 20) return ONES[n]!;
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o === 0 ? TENS[t]! : `${TENS[t]}-${ONES[o]}`;
}

/** Natural numeric distractors: ±1, ±2, ±10, digit swap — kept in [min, max]. */
function numDistractors(rng: Rng, answer: number, min = 0, max = 100): string[] {
  const cands = new Set<number>();
  const deltas = [1, -1, 2, -2, 10, -10, 3, -3, 5, -5];
  for (const d of shuffle(rng, deltas)) cands.add(answer + d);
  if (answer >= 10 && answer <= 99 && answer % 10 !== 0) {
    cands.add((answer % 10) * 10 + Math.floor(answer / 10));
  }
  let guard = 0;
  while (cands.size < 8 && guard < 50) {
    cands.add(randomInt(rng, min, max));
    guard += 1;
  }
  return [...cands].filter((c) => c !== answer && c >= min && c <= max).map(String);
}

function numItem(
  rng: Rng,
  question: string,
  visual: string,
  answer: number,
  min = 0,
  max = 100,
): GeneratedItem {
  const a = String(answer);
  return {
    question,
    visual,
    answer: a,
    options: finalize(rng, a, numDistractors(rng, answer, min, max)),
  };
}

const NAMES = [
  'Riya',
  'Aman',
  'Meera',
  'Kabir',
  'Anu',
  'Ravi',
  'Zoya',
  'Arjun',
  'Isha',
  'Dev',
  'Sara',
  'Nikhil',
];
const THINGS = [
  { word: 'apples', emoji: '🍎' },
  { word: 'balloons', emoji: '🎈' },
  { word: 'pencils', emoji: '✏️' },
  { word: 'marbles', emoji: '🔵' },
  { word: 'mangoes', emoji: '🥭' },
  { word: 'stickers', emoji: '⭐' },
  { word: 'books', emoji: '📚' },
  { word: 'flowers', emoji: '🌸' },
  { word: 'toffees', emoji: '🍬' },
  { word: 'shells', emoji: '🐚' },
];

/** Two-digit pair whose sum is ≤ 100 with no carrying in the ones place. */
function noCarryAddPair(rng: Rng): [number, number] {
  for (let i = 0; i < 50; i += 1) {
    const a = randomInt(rng, 10, 89);
    const b = randomInt(rng, 10, 99 - a);
    if ((a % 10) + (b % 10) <= 9) return [a, b];
  }
  return [23, 45];
}

/** Two-digit subtraction with no borrowing in the ones place. */
function noBorrowSubPair(rng: Rng): [number, number] {
  for (let i = 0; i < 50; i += 1) {
    const a = randomInt(rng, 20, 99);
    const b = randomInt(rng, 10, a);
    if (b % 10 <= a % 10) return [a, b];
  }
  return [68, 25];
}

const SHAPES = ['🔺', '🔵', '🟩', '⭐', '🟡', '❤️'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const FRUITS = [
  { name: 'Apple', plural: 'apples', emoji: '🍎' },
  { name: 'Banana', plural: 'bananas', emoji: '🍌' },
  { name: 'Orange', plural: 'oranges', emoji: '🍊' },
  { name: 'Pear', plural: 'pears', emoji: '🍐' },
  { name: 'Mango', plural: 'mangoes', emoji: '🥭' },
];

// ── generators ───────────────────────────────────────────────────────────────

const compare: Gen = (rng) => {
  const a = randomInt(rng, 1, 100);
  const b = rng() < 0.1 ? a : randomInt(rng, 1, 100);
  const answer = a > b ? '>' : a < b ? '<' : '=';
  return {
    question: `${a} ___ ${b}  (Use >, < or =)`,
    visual: `${a} ☐ ${b}`,
    answer,
    options: shuffle(rng, ['>', '<', '=']),
  };
};

const biggestSmallest: Gen = (rng) => {
  const set = new Set<number>();
  while (set.size < 4) set.add(randomInt(rng, 1, 100));
  const nums = [...set];
  const biggest = rng() < 0.5;
  const answer = String(biggest ? Math.max(...nums) : Math.min(...nums));
  return {
    question: `Which number is the ${biggest ? 'BIGGEST' : 'SMALLEST'}?`,
    visual: biggest ? '🐘' : '🐜',
    answer,
    options: shuffle(rng, nums.map(String)),
  };
};

const beforeAfterBetween: Gen = (rng) => {
  const n = randomInt(rng, 2, 99);
  const mode = randomInt(rng, 0, 2);
  if (mode === 0) return numItem(rng, `What comes just AFTER ${n}?`, '➡️', n + 1, 1, 100);
  if (mode === 1) return numItem(rng, `What comes just BEFORE ${n}?`, '⬅️', n - 1, 0, 100);
  return numItem(rng, `What comes BETWEEN ${n - 1} and ${n + 1}?`, '↔️', n, 0, 100);
};

const oneMoreLess: Gen = (rng) => {
  const step = rng() < 0.6 ? 1 : 10;
  const more = rng() < 0.5;
  const n = more ? randomInt(rng, 1, 100 - step) : randomInt(rng, step, 100);
  const answer = more ? n + step : n - step;
  const word = step === 1 ? '1' : '10';
  return numItem(
    rng,
    `What is ${word} ${more ? 'more' : 'less'} than ${n}?`,
    more ? '➕' : '➖',
    answer,
  );
};

const placeValue: Gen = (rng) => {
  const n = randomInt(rng, 11, 99);
  const t = Math.floor(n / 10);
  const o = n % 10;
  const mode = randomInt(rng, 0, 2);
  if (mode === 0) {
    const options = finalize(rng, String(t), [
      String(o),
      String(n),
      String(t + 1),
      String(Math.max(0, t - 1)),
    ]);
    return { question: `In ${n}, how many TENS?`, visual: `${n}`, answer: String(t), options };
  }
  if (mode === 1) {
    const options = finalize(rng, String(o), [
      String(t),
      String(n),
      String((o + 1) % 10),
      String((o + 9) % 10),
    ]);
    return { question: `In ${n}, how many ONES?`, visual: `${n}`, answer: String(o), options };
  }
  const swapped = o * 10 + t;
  const distractors = [swapped, t + o, n + 10, n - 1].filter((x) => x !== n && x >= 0).map(String);
  return {
    question: `${t} tens and ${o} ones make ___`,
    visual: `${'🔟'.repeat(Math.min(t, 9))} ${'🟡'.repeat(o)}`.trim(),
    answer: String(n),
    options: finalize(rng, String(n), distractors),
  };
};

const numberNames: Gen = (rng) => {
  const n = randomInt(rng, 1, 100);
  const word = numberToWords(n);
  const near = [n + 1, n - 1, n + 10, n - 10, (n % 10) * 10 + Math.floor(n / 10)].filter(
    (x) => x !== n && x >= 1 && x <= 100,
  );
  if (rng() < 0.5) {
    return {
      question: `Which number is "${word}"?`,
      visual: '🔤',
      answer: String(n),
      options: finalize(rng, String(n), near.map(String)),
    };
  }
  return {
    question: `How do we write ${n} in words?`,
    visual: `${n}`,
    answer: word,
    options: finalize(rng, word, near.map(numberToWords)),
  };
};

const tens: Gen = (rng) => {
  const t = randomInt(rng, 1, 10);
  const mode = randomInt(rng, 0, 2);
  if (mode === 0) return numItem(rng, `How many tens make ${t * 10}?`, '🔟', t, 0, 10);
  if (mode === 1) return numItem(rng, `${t} tens = ___`, '🔟'.repeat(t), t * 10, 0, 100);
  const start = randomInt(rng, 1, 7);
  const seq = [start, start + 1, start + 2].map((x) => x * 10);
  return numItem(rng, `Count in tens: ${seq.join(', ')}, ___`, '🔟', (start + 3) * 10, 10, 100);
};

const skipCount: Gen = (rng) => {
  const step = pickRandom(rng, [2, 5, 10] as const);
  const startK = randomInt(rng, 1, Math.floor(100 / step) - 3);
  const seq = [0, 1, 2].map((i) => (startK + i) * step);
  const answer = (startK + 3) * step;
  const icon = step === 2 ? '🐸' : step === 5 ? '🖐️' : '🔟';
  const a = String(answer);
  const distractors = [answer + 1, answer - 1, answer + step, answer - step * 2]
    .filter((x) => x !== answer && x > 0 && x <= 105)
    .map(String);
  return {
    question: `Skip count by ${step}s: ${seq.join(', ')}, ___`,
    visual: icon,
    answer: a,
    options: finalize(rng, a, distractors),
  };
};

const evenOdd: Gen = (rng) => {
  if (rng() < 0.6) {
    const n = randomInt(rng, 1, 100);
    return {
      question: `Is ${n} EVEN or ODD?`,
      visual: `${n}`,
      answer: n % 2 === 0 ? 'Even' : 'Odd',
      options: shuffle(rng, ['Even', 'Odd']),
    };
  }
  const wantEven = rng() < 0.5;
  const answer = randomInt(rng, 1, 50) * 2 - (wantEven ? 0 : 1);
  const others = new Set<number>();
  while (others.size < 3) {
    const x = randomInt(rng, 1, 50) * 2 - (wantEven ? 1 : 0);
    if (x !== answer) others.add(x);
  }
  return {
    question: `Which number is ${wantEven ? 'EVEN' : 'ODD'}?`,
    visual: wantEven ? '👫' : '🧍',
    answer: String(answer),
    options: shuffle(rng, [String(answer), ...[...others].map(String)]),
  };
};

const numberPattern: Gen = (rng) => {
  const step = pickRandom(rng, [1, 1, 2, 3, 5, 10] as const);
  const start = randomInt(rng, 1, 100 - step * 4);
  const seq = [0, 1, 2, 3, 4].map((i) => start + i * step);
  const missing = randomInt(rng, 1, 4);
  const answer = seq[missing]!;
  const shown = seq.map((v, i) => (i === missing ? '__' : String(v))).join(', ');
  const distractors = [answer + 1, answer - 1, answer + step, answer - step, answer + 10]
    .filter((x) => x !== answer && x >= 0 && x <= 100)
    .map(String);
  return {
    question: `Find the missing number: ${shown}`,
    visual: '🔢',
    answer: String(answer),
    options: finalize(rng, String(answer), distractors),
  };
};

const shapePattern: Gen = (rng) => {
  const [a, b, c] = shuffle(rng, SHAPES) as [string, string, string];
  const unit = pickRandom(rng, [
    [a, b],
    [a, a, b],
    [a, b, b],
    [a, b, c],
  ]);
  const total = unit.length * 2 + randomInt(rng, 1, unit.length - 1);
  const seq = Array.from({ length: total }, (_, i) => unit[i % unit.length]!);
  const answer = unit[total % unit.length]!;
  const pool = SHAPES.filter((s) => s !== answer);
  return {
    question: 'What comes next in the pattern?',
    visual: `${seq.join(' ')}  ❓`,
    answer,
    options: finalize(rng, answer, [...unit.filter((s) => s !== answer), ...pool]),
  };
};

const order: Gen = (rng) => {
  const set = new Set<number>();
  while (set.size < 4) set.add(randomInt(rng, 1, 100));
  const nums = [...set];
  const asc = rng() < 0.5;
  const sorted = [...nums].sort((x, y) => (asc ? x - y : y - x));
  const fmt = (arr: number[]) => arr.join(', ');
  const answer = fmt(sorted);
  const distractors = new Set<string>([fmt([...sorted].reverse())]);
  let guard = 0;
  while (distractors.size < 3 && guard < 30) {
    const p = fmt(shuffle(rng, nums));
    if (p !== answer) distractors.add(p);
    guard += 1;
  }
  return {
    question: asc
      ? 'Which is in ASCENDING order (smallest to biggest)?'
      : 'Which is in DESCENDING order (biggest to smallest)?',
    visual: asc ? '📈' : '📉',
    answer,
    options: finalize(rng, answer, [...distractors]),
  };
};

const wordProblem: Gen = (rng) => {
  const name = pickRandom(rng, NAMES);
  const thing = pickRandom(rng, THINGS);
  const add = rng() < 0.5;
  const twoDigit = rng() < 0.6;
  if (add) {
    const [a, b] = twoDigit ? noCarryAddPair(rng) : [randomInt(rng, 1, 9), randomInt(rng, 1, 9)];
    const q = pickRandom(rng, [
      `${name} has ${a} ${thing.word}. ${name} gets ${b} more. How many ${thing.word} now?`,
      `There are ${a} ${thing.word} in one box and ${b} in another. How many in all?`,
      `${name} collected ${a} ${thing.word} on Monday and ${b} on Tuesday. How many altogether?`,
    ]);
    return numItem(rng, q, thing.emoji, a + b);
  }
  const [a, b] = twoDigit ? noBorrowSubPair(rng) : [randomInt(rng, 5, 18), randomInt(rng, 1, 4)];
  const q = pickRandom(rng, [
    `${name} had ${a} ${thing.word}. ${name} gave away ${b}. How many are left?`,
    `There were ${a} ${thing.word}. ${b} were used. How many are left?`,
    `${name} has ${a} ${thing.word}. ${name}'s friend has ${b}. How many more does ${name} have?`,
  ]);
  return numItem(rng, q, thing.emoji, a - b);
};

const money: Gen = (rng) => {
  const mode = randomInt(rng, 0, 2);
  if (mode === 0) {
    const coins: number[] = [];
    const count = randomInt(rng, 2, 3);
    for (let i = 0; i < count; i += 1) coins.push(pickRandom(rng, [1, 2, 5, 10, 20]));
    const total = coins.reduce((s, x) => s + x, 0);
    return numItem(rng, `₹${coins.join(' + ₹')} = ₹ ___`, '🪙', total);
  }
  if (mode === 1) {
    const note = pickRandom(rng, [2, 5, 10, 20, 50] as const);
    const k = randomInt(rng, 2, Math.floor(100 / note));
    const kind = note >= 20 ? 'notes' : 'coins';
    return numItem(rng, `How many ₹${note} ${kind} make ₹${note * k}?`, '💵', k, 1, 50);
  }
  const price = randomInt(rng, 2, 9) * 5;
  const paid = price < 50 ? 50 : 100;
  return numItem(
    rng,
    `A toy costs ₹${price}. You pay ₹${paid}. How much change do you get back?`,
    '🧸',
    paid - price,
  );
};

// Clock-face emoji: U+1F550 (1:00) … U+1F55B (12:00), U+1F55C (1:30) … U+1F567 (12:30).
function clockEmoji(hour: number, half: boolean): string {
  return String.fromCodePoint((half ? 0x1f55c : 0x1f550) + hour - 1);
}

const clock: Gen = (rng) => {
  const hour = randomInt(rng, 1, 12);
  const half = rng() < 0.4;
  const label = (h: number, hf: boolean) => (hf ? `half past ${h}` : `${h} o'clock`);
  const answer = label(hour, half);
  const other = ((hour % 12) + 1) as number;
  const prev = (((hour + 10) % 12) + 1) as number;
  const distractors = [
    label(hour, !half),
    label(other, half),
    label(prev, half),
    label(other, !half),
  ];
  if (rng() < 0.5) {
    return {
      question: 'What time does the clock show?',
      visual: clockEmoji(hour, half),
      answer,
      options: finalize(rng, answer, distractors),
    };
  }
  const q = half
    ? `The long hand is on 6 and the short hand is just after ${hour}. What time is it?`
    : `The long hand is on 12 and the short hand is on ${hour}. What time is it?`;
  return { question: q, visual: '🕰️', answer, options: finalize(rng, answer, distractors) };
};

const daysMonths: Gen = (rng) => {
  const useMonths = rng() < 0.5;
  const list = useMonths ? MONTHS : DAYS;
  const i = randomInt(rng, 0, list.length - 1);
  const after = rng() < 0.5;
  const answer = list[(i + (after ? 1 : list.length - 1)) % list.length]!;
  const distractors = list.filter((x) => x !== answer && x !== list[i]);
  return {
    question: `Which ${useMonths ? 'month' : 'day'} comes ${after ? 'AFTER' : 'BEFORE'} ${list[i]}?`,
    visual: useMonths ? '🗓️' : '📅',
    answer,
    options: finalize(rng, answer, distractors),
  };
};

const countBack: Gen = (rng) => {
  const forward = rng() < 0.4;
  const k = randomInt(rng, 1, 5);
  const n = forward ? randomInt(rng, 1, 100 - k) : randomInt(rng, k + 1, 100);
  return numItem(
    rng,
    `Start at ${n}. Count ${forward ? 'forward' : 'back'} ${k}. Where do you stop?`,
    forward ? '🐇➡️' : '⬅️🐢',
    forward ? n + k : n - k,
  );
};

const pictograph: Gen = (rng) => {
  const picks = shuffle(rng, FRUITS).slice(0, 3);
  const counts = new Set<number>();
  while (counts.size < 3) counts.add(randomInt(rng, 1, 9));
  const rows = picks.map((f, i) => ({ ...f, n: [...counts][i]! }));
  const chart = rows.map((r) => `${r.name}: ${r.emoji.repeat(r.n)}`).join('\n');
  const mode = randomInt(rng, 0, 3);
  if (mode === 0) {
    const r = pickRandom(rng, rows);
    return numItem(rng, `Look at the chart. How many ${r.plural}?`, chart, r.n, 0, 12);
  }
  if (mode === 1) {
    const most = rng() < 0.5;
    const target = [...rows].sort((x, y) => (most ? y.n - x.n : x.n - y.n))[0]!;
    return {
      question: `Look at the chart. Which fruit is ${most ? 'MOST' : 'LEAST'}?`,
      visual: chart,
      answer: target.name,
      options: shuffle(
        rng,
        rows.map((r) => r.name),
      ),
    };
  }
  if (mode === 2) {
    const total = rows.reduce((s, r) => s + r.n, 0);
    return numItem(rng, 'Look at the chart. How many fruits in all?', chart, total, 0, 30);
  }
  const [x, y] = [...rows].sort((p, q) => q.n - p.n) as [(typeof rows)[0], (typeof rows)[0]];
  return numItem(
    rng,
    `Look at the chart. How many more ${x.plural} than ${y.plural}?`,
    chart,
    x.n - y.n,
    0,
    9,
  );
};

const numberBonds: Gen = (rng) => {
  const target = pickRandom(rng, [10, 10, 20, 50, 100] as const);
  const unit = target === 100 ? pickRandom(rng, [5, 10]) : target === 50 ? 5 : 1;
  const a = randomInt(rng, 1, target / unit - 1) * unit;
  const answer = target - a;
  const first = rng() < 0.5;
  const q = first ? `${a} + ___ = ${target}` : `___ + ${a} = ${target}`;
  return numItem(rng, `Make ${target}: ${q}`, '🧩', answer, 0, target);
};

const addThree: Gen = (rng) => {
  if (rng() < 0.7) {
    const [a, b, c] = [randomInt(rng, 1, 9), randomInt(rng, 1, 9), randomInt(rng, 1, 9)];
    return numItem(rng, `${a} + ${b} + ${c} = ?`, '➕➕', a + b + c, 0, 30);
  }
  const a = randomInt(rng, 1, 5) * 10;
  const b = randomInt(rng, 1, 3) * 10;
  const c = randomInt(rng, 1, Math.max(1, (100 - a - b) / 10)) * 10;
  return numItem(rng, `${a} + ${b} + ${c} = ?`, '🔟➕', a + b + c);
};

const quickAdd: Gen = (rng) => {
  const tier = randomInt(rng, 0, 2);
  if (tier === 0) {
    const a = randomInt(rng, 1, 9);
    const b = randomInt(rng, 1, 9);
    return numItem(rng, `${a} + ${b} = ?`, '⚡', a + b, 0, 20);
  }
  if (tier === 1) {
    const a = randomInt(rng, 11, 89);
    const b = randomInt(rng, 1, Math.min(9, 9 - (a % 10)) || 1);
    return numItem(rng, `${a} + ${b} = ?`, '⚡', a + b);
  }
  const a = randomInt(rng, 1, 8) * 10;
  const b = randomInt(rng, 1, 10 - a / 10) * 10;
  return numItem(rng, `${a} + ${b} = ?`, '⚡', a + b);
};

const quickSub: Gen = (rng) => {
  const tier = randomInt(rng, 0, 2);
  if (tier === 0) {
    const a = randomInt(rng, 2, 18);
    const b = randomInt(rng, 1, Math.min(9, a));
    return numItem(rng, `${a} - ${b} = ?`, '⚡', a - b, 0, 20);
  }
  if (tier === 1) {
    const a = randomInt(rng, 21, 99);
    const b = randomInt(rng, 1, Math.max(1, a % 10));
    return numItem(rng, `${a} - ${b} = ?`, '⚡', a - b);
  }
  const a = randomInt(rng, 2, 10) * 10;
  const b = randomInt(rng, 1, a / 10 - 1) * 10;
  return numItem(rng, `${a} - ${b} = ?`, '⚡', a - b);
};

const add2digit: Gen = (rng) => {
  const [a, b] = noCarryAddPair(rng);
  return numItem(rng, `${a} + ${b} = ?`, '➕', a + b);
};

const sub2digit: Gen = (rng) => {
  const [a, b] = noBorrowSubPair(rng);
  return numItem(rng, `${a} - ${b} = ?`, '➖', a - b);
};

const doubling: Gen = (rng) => {
  const n = rng() < 0.6 ? randomInt(rng, 1, 20) : randomInt(rng, 2, 10) * 5;
  if (rng() < 0.3 && n % 2 === 0) {
    return numItem(rng, `Half of ${n} is ___`, '✂️', n / 2, 0, 50);
  }
  return rng() < 0.5
    ? numItem(rng, `Double of ${n} is ___`, '👯', n * 2)
    : numItem(rng, `${n} + ${n} = ?`, '👯', n * 2);
};

export const PROCEDURAL_GENERATORS: Readonly<Record<string, Gen>> = {
  compare,
  biggestSmallest,
  beforeAfterBetween,
  oneMoreLess,
  placeValue,
  numberNames,
  tens,
  skipCount,
  evenOdd,
  numberPattern,
  shapePattern,
  order,
  wordProblem,
  money,
  clock,
  daysMonths,
  countBack,
  pictograph,
  numberBonds,
  addThree,
  quickAdd,
  quickSub,
  add2digit,
  sub2digit,
  doubling,
  ...LANGUAGE_GENERATORS,
  ...EVS_GENERATORS,
};

/**
 * Content identity of a generated item. Fact generators set `key` (the
 * wording already identifies the fact). Otherwise it includes the sorted
 * options: some generators share one wording ("Which number is the
 * BIGGEST?") and differ only in the numbers offered.
 */
export function proceduralKey(item: GeneratedItem): string {
  if (item.key) return item.key;
  return `${item.question}||${item.visual}||${item.answer}||${[...item.options].sort().join(',')}`;
}

/** Most items one batch may share the exact same wording and visual. */
export const MAX_PER_WORDING = 2;

/**
 * Up to `count` unique generated items from the named generators (round-
 * robin), skipping any whose question text is in `exclude` (authored items).
 */
export function generateProceduralItems(
  names: readonly string[],
  rng: Rng,
  count: number,
  exclude: ReadonlySet<string> = new Set(),
): GeneratedItem[] {
  const gens = names.map((n) => {
    const g = PROCEDURAL_GENERATORS[n];
    if (!g) throw new Error(`Unknown procedural generator "${n}"`);
    return g;
  });
  if (gens.length === 0) return [];
  const out: GeneratedItem[] = [];
  const seen = new Set<string>();
  const perWording = new Map<string, number>();
  for (let attempt = 0; out.length < count && attempt < count * 8; attempt += 1) {
    const item = gens[attempt % gens.length]!(rng);
    const key = proceduralKey(item);
    if (seen.has(key) || exclude.has(item.question)) continue;
    // Fixed-wording generators ("Which one is a GOOD habit?") differ only in
    // their options; cap each wording so one session never feels repetitive.
    const wording = `${item.question}||${item.visual}`;
    const uses = perWording.get(wording) ?? 0;
    if (uses >= MAX_PER_WORDING) continue;
    perWording.set(wording, uses + 1);
    seen.add(key);
    out.push(item);
  }
  return out;
}
