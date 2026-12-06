import type { Rng } from '../../../../services/rng';
import { pickRandom, randomInt, shuffle } from '../../../../services/rng';
import { factPair, finalize, mcq, oneOf, speakable, type Gen, type GeneratedItem } from './genKit';

/**
 * Procedural generators for the language subjects (CBSE Class 1 English,
 * Hindi, Kannada). Each one draws from a curated word table, so every
 * fact is hand-checked while the combinations stay endless.
 */

// ═════════════════════════════════════════════════════════════════════════
// ENGLISH
// ═════════════════════════════════════════════════════════════════════════

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const VOWELS = ['A', 'E', 'I', 'O', 'U'];
const CONSONANTS = LETTERS.filter((l) => !VOWELS.includes(l));
const LOOKALIKE: Record<string, string[]> = {
  b: ['d', 'p', 'q'],
  d: ['b', 'p', 'q'],
  p: ['q', 'b', 'd'],
  q: ['p', 'g', 'd'],
  m: ['n', 'w', 'u'],
  n: ['m', 'u', 'h'],
  u: ['n', 'v', 'w'],
  w: ['m', 'v', 'u'],
  i: ['j', 'l', 't'],
  j: ['i', 'g', 'y'],
  g: ['q', 'j', 'y'],
  h: ['n', 'b', 'k'],
};

/** Letters within ±3 places of index `i` (believable wrong answers). */
function nearLetters(i: number): string[] {
  return LETTERS.filter((_, j) => j !== i && Math.abs(j - i) <= 3);
}

const engAlphabet: Gen = (rng) => {
  const mode = randomInt(rng, 0, 6);
  if (mode === 0) {
    const i = randomInt(rng, 0, 24);
    return mcq(
      rng,
      `Which letter comes AFTER ${LETTERS[i]}?`,
      `${LETTERS[i]} ➡️ ?`,
      LETTERS[i + 1]!,
      nearLetters(i + 1),
    );
  }
  if (mode === 1) {
    const i = randomInt(rng, 1, 25);
    return mcq(
      rng,
      `Which letter comes BEFORE ${LETTERS[i]}?`,
      `? ⬅️ ${LETTERS[i]}`,
      LETTERS[i - 1]!,
      nearLetters(i - 1),
    );
  }
  if (mode === 2) {
    const i = randomInt(rng, 1, 24);
    return mcq(
      rng,
      `Which letter comes BETWEEN ${LETTERS[i - 1]} and ${LETTERS[i + 1]}?`,
      `${LETTERS[i - 1]} _ ${LETTERS[i + 1]}`,
      LETTERS[i]!,
      nearLetters(i),
    );
  }
  if (mode === 3) {
    const start = randomInt(rng, 0, 22);
    const gap = randomInt(rng, 1, 3);
    const run = LETTERS.slice(start, start + 4).map((l, k) => (k === gap ? '_' : l));
    return mcq(
      rng,
      'Find the missing letter.',
      run.join(' '),
      LETTERS[start + gap]!,
      nearLetters(start + gap),
    );
  }
  if (mode === 4) return oneOf(rng, 'Which letter is a VOWEL?', '🔤', VOWELS, CONSONANTS);
  if (mode === 5) return oneOf(rng, 'Which letter is a CONSONANT?', '🔤', CONSONANTS, VOWELS);
  const L = pickRandom(rng, LETTERS);
  const small = L.toLowerCase();
  const pool =
    LOOKALIKE[small] ??
    shuffle(rng, LETTERS)
      .slice(0, 6)
      .map((l) => l.toLowerCase());
  return mcq(rng, `Which is the small letter of ${L}?`, L, small, pool);
};

const RHYME_FAMILIES: readonly (readonly string[])[] = [
  ['CAT', 'HAT', 'BAT', 'MAT', 'RAT'],
  ['FAN', 'MAN', 'PAN', 'CAN', 'VAN'],
  ['HEN', 'PEN', 'TEN', 'MEN'],
  ['PIG', 'WIG', 'BIG', 'DIG'],
  ['TOP', 'MOP', 'HOP', 'POP'],
  ['SUN', 'BUN', 'FUN', 'RUN'],
  ['CAKE', 'LAKE', 'MAKE', 'BAKE', 'SNAKE'],
  ['KING', 'RING', 'SING', 'WING'],
  ['BELL', 'WELL', 'SHELL', 'TELL'],
  ['BALL', 'WALL', 'TALL', 'CALL', 'FALL'],
  ['BEE', 'TREE', 'SEE', 'THREE'],
  ['SOCK', 'ROCK', 'CLOCK', 'LOCK'],
  ['BUG', 'MUG', 'RUG', 'JUG', 'HUG'],
  ['BOX', 'FOX'],
  ['RED', 'BED'],
];
const RHYME_EMOJI: Record<string, string> = {
  CAT: '🐱',
  HAT: '🎩',
  BAT: '🦇',
  RAT: '🐀',
  MAN: '👨',
  PAN: '🍳',
  VAN: '🚐',
  HEN: '🐔',
  PEN: '🖊️',
  TEN: '🔟',
  PIG: '🐷',
  SUN: '☀️',
  CAKE: '🎂',
  SNAKE: '🐍',
  KING: '🤴',
  RING: '💍',
  BELL: '🔔',
  SHELL: '🐚',
  BALL: '⚽',
  BEE: '🐝',
  TREE: '🌳',
  SOCK: '🧦',
  CLOCK: '⏰',
  LOCK: '🔒',
  BUG: '🐛',
  MUG: '☕',
  BOX: '📦',
  FOX: '🦊',
  BED: '🛏️',
  RED: '🔴',
};
const rhymeVisual = (w: string) => `${RHYME_EMOJI[w] ?? '🎵'} ${w}`;

const engRhyme: Gen = (rng) => {
  const fam = pickRandom(rng, RHYME_FAMILIES);
  const outsiders = RHYME_FAMILIES.filter((f) => f !== fam).flat();
  const [target, match] = shuffle(rng, fam) as [string, string];
  if (fam.length >= 3 && rng() < 0.35) {
    const rhymers = shuffle(
      rng,
      fam.filter((w) => w !== target),
    ).slice(0, 3);
    const odd = pickRandom(rng, outsiders);
    return {
      question: `Which word does NOT rhyme with ${target}?`,
      visual: rhymeVisual(target),
      answer: odd,
      options: shuffle(rng, [odd, ...rhymers]),
    };
  }
  return mcq(rng, `${target} rhymes with…`, rhymeVisual(target), match, outsiders);
};

const OPPOSITES: readonly (readonly [string, string])[] = [
  ['BIG', 'SMALL'],
  ['HOT', 'COLD'],
  ['UP', 'DOWN'],
  ['DAY', 'NIGHT'],
  ['HAPPY', 'SAD'],
  ['FAST', 'SLOW'],
  ['TALL', 'SHORT'],
  ['OPEN', 'CLOSE'],
  ['IN', 'OUT'],
  ['WET', 'DRY'],
  ['FULL', 'EMPTY'],
  ['OLD', 'NEW'],
  ['HARD', 'SOFT'],
  ['HEAVY', 'LIGHT'],
  ['CLEAN', 'DIRTY'],
  ['PUSH', 'PULL'],
  ['COME', 'GO'],
  ['YES', 'NO'],
  ['TOP', 'BOTTOM'],
  ['EARLY', 'LATE'],
  ['GIVE', 'TAKE'],
  ['RICH', 'POOR'],
  ['INSIDE', 'OUTSIDE'],
  ['NEAR', 'FAR'],
  ['THICK', 'THIN'],
  ['LOUD', 'QUIET'],
  ['SWEET', 'SOUR'],
  ['WIN', 'LOSE'],
  ['BEFORE', 'AFTER'],
  ['LAUGH', 'CRY'],
  ['GOOD', 'BAD'],
  ['HIGH', 'LOW'],
  ['LEFT', 'RIGHT'],
  ['FIRST', 'LAST'],
  ['BUY', 'SELL'],
  ['STRONG', 'WEAK'],
  ['SIT', 'STAND'],
  ['FRONT', 'BACK'],
  ['BLACK', 'WHITE'],
  ['ASLEEP', 'AWAKE'],
  ['SMOOTH', 'ROUGH'],
  ['START', 'FINISH'],
];
const OPPOSITE_WORDS = OPPOSITES.flat();

const engOpposites: Gen = (rng) => {
  const pair = pickRandom(rng, OPPOSITES);
  const [w, ans] = rng() < 0.5 ? pair : ([pair[1], pair[0]] as const);
  return mcq(
    rng,
    `Opposite of ${w} is…`,
    `${w} ↔️ ?`,
    ans,
    OPPOSITE_WORDS.filter((x) => x !== w),
  );
};

interface PluralRow {
  s: string;
  p: string;
  e: string;
}
const PLURALS: readonly PluralRow[] = [
  { s: 'CAT', p: 'CATS', e: '🐱' },
  { s: 'DOG', p: 'DOGS', e: '🐶' },
  { s: 'PEN', p: 'PENS', e: '🖊️' },
  { s: 'BOOK', p: 'BOOKS', e: '📘' },
  { s: 'CUP', p: 'CUPS', e: '☕' },
  { s: 'CAR', p: 'CARS', e: '🚗' },
  { s: 'TREE', p: 'TREES', e: '🌳' },
  { s: 'BALL', p: 'BALLS', e: '⚽' },
  { s: 'HAT', p: 'HATS', e: '🎩' },
  { s: 'KITE', p: 'KITES', e: '🪁' },
  { s: 'FROG', p: 'FROGS', e: '🐸' },
  { s: 'BIRD', p: 'BIRDS', e: '🐦' },
  { s: 'DUCK', p: 'DUCKS', e: '🦆' },
  { s: 'STAR', p: 'STARS', e: '⭐' },
  { s: 'TOY', p: 'TOYS', e: '🧸' },
  { s: 'EGG', p: 'EGGS', e: '🥚' },
  { s: 'APPLE', p: 'APPLES', e: '🍎' },
  { s: 'BOX', p: 'BOXES', e: '📦' },
  { s: 'FOX', p: 'FOXES', e: '🦊' },
  { s: 'BUS', p: 'BUSES', e: '🚌' },
  { s: 'GLASS', p: 'GLASSES', e: '🥛' },
  { s: 'DISH', p: 'DISHES', e: '🍽️' },
  { s: 'BRUSH', p: 'BRUSHES', e: '🖌️' },
  { s: 'WATCH', p: 'WATCHES', e: '⌚' },
  { s: 'PEACH', p: 'PEACHES', e: '🍑' },
  { s: 'DRESS', p: 'DRESSES', e: '👗' },
  { s: 'BABY', p: 'BABIES', e: '👶' },
  { s: 'PUPPY', p: 'PUPPIES', e: '🐶' },
  { s: 'CHERRY', p: 'CHERRIES', e: '🍒' },
  { s: 'BUTTERFLY', p: 'BUTTERFLIES', e: '🦋' },
  { s: 'LADY', p: 'LADIES', e: '👩' },
  { s: 'STORY', p: 'STORIES', e: '📖' },
  { s: 'MAN', p: 'MEN', e: '👨' },
  { s: 'WOMAN', p: 'WOMEN', e: '👩' },
  { s: 'CHILD', p: 'CHILDREN', e: '🧒' },
  { s: 'MOUSE', p: 'MICE', e: '🐭' },
  { s: 'FOOT', p: 'FEET', e: '🦶' },
  { s: 'TOOTH', p: 'TEETH', e: '🦷' },
  { s: 'GOOSE', p: 'GEESE', e: '🪿' },
];

function wrongPlurals(row: PluralRow): string[] {
  const { s, p } = row;
  const stem = s.endsWith('Y') ? s.slice(0, -1) : s;
  // "MENS"/"MICES" are real mistakes; "CATSS" is not.
  const irregular = !p.startsWith(s) && !p.startsWith(stem);
  return [s, `${s}S`, `${s}ES`, `${stem}IES`, ...(irregular ? [`${p}S`] : [])].filter(
    (w) => w !== p,
  );
}

const engPlurals: Gen = (rng) => {
  const row = pickRandom(rng, PLURALS);
  if (rng() < 0.7) {
    return mcq(
      rng,
      `Plural of ${row.s} is…`,
      `${row.e}→${row.e}${row.e}`,
      row.p,
      wrongPlurals(row),
    );
  }
  const others = PLURALS.filter((r) => r !== row).map((r) => r.s);
  return mcq(rng, `Singular of ${row.p} is…`, `${row.e}${row.e}→${row.e}`, row.s, [
    row.p,
    ...shuffle(rng, others).slice(0, 3),
  ]);
};

const AN_WORDS: readonly (readonly [string, string])[] = [
  ['APPLE', '🍎'],
  ['EGG', '🥚'],
  ['ANT', '🐜'],
  ['OWL', '🦉'],
  ['ELEPHANT', '🐘'],
  ['UMBRELLA', '☂️'],
  ['ORANGE', '🍊'],
  ['ICE CREAM', '🍦'],
  ['ONION', '🧅'],
  ['OX', '🐂'],
  ['EAGLE', '🦅'],
  ['ARROW', '🏹'],
  ['OCTOPUS', '🐙'],
  ['AXE', '🪓'],
  ['ENVELOPE', '✉️'],
  ['EYE', '👁️'],
  ['EAR', '👂'],
  ['INSECT', '🐛'],
  ['ASTRONAUT', '🧑‍🚀'],
];
const A_WORDS: readonly (readonly [string, string])[] = [
  ['CAT', '🐱'],
  ['DOG', '🐶'],
  ['BALL', '⚽'],
  ['BOOK', '📘'],
  ['CAR', '🚗'],
  ['KITE', '🪁'],
  ['FISH', '🐟'],
  ['PEN', '🖊️'],
  ['TREE', '🌳'],
  ['BANANA', '🍌'],
  ['HAT', '🎩'],
  ['HOUSE', '🏠'],
  ['BUS', '🚌'],
  ['DUCK', '🦆'],
  ['STAR', '⭐'],
  ['LION', '🦁'],
  ['RABBIT', '🐰'],
  ['FLOWER', '🌸'],
  ['DRUM', '🥁'],
  ['CAKE', '🎂'],
  ['HORSE', '🐴'],
  ['SHIP', '🚢'],
  ['CLOCK', '⏰'],
];

const engArticles: Gen = (rng) => {
  const useAn = rng() < 0.5;
  const [word, emoji] = pickRandom(rng, useAn ? AN_WORDS : A_WORDS);
  const question = `Fill in A or AN: ___ ${word}`;
  const answer = useAn ? 'AN' : 'A';
  return {
    question,
    visual: emoji,
    answer,
    options: shuffle(rng, ['A', 'AN']),
    key: `${question}||${answer}`,
  };
};

const BE_SUBJECTS: readonly (readonly [string, 'am' | 'is' | 'are'])[] = [
  ['I', 'am'],
  ['He', 'is'],
  ['She', 'is'],
  ['It', 'is'],
  ['The cat', 'is'],
  ['My mother', 'is'],
  ['Ravi', 'is'],
  ['Meera', 'is'],
  ['We', 'are'],
  ['They', 'are'],
  ['You', 'are'],
  ['The dogs', 'are'],
  ['Ravi and Meera', 'are'],
  ['My friends', 'are'],
];
const BE_PREDICATES: readonly (readonly [string, string])[] = [
  ['happy', '😊'],
  ['in the garden', '🌷'],
  ['at school', '🏫'],
  ['very tall', '📏'],
  ['hungry', '🍽️'],
  ['ready to play', '⚽'],
  ['at home', '🏠'],
  ['sleepy', '😴'],
  ['in the park', '🌳'],
  ['very kind', '💛'],
];

const engIsAmAre: Gen = (rng) => {
  const [subj, be] = pickRandom(rng, BE_SUBJECTS);
  const [pred, emoji] = pickRandom(rng, BE_PREDICATES);
  const question = `${subj} ___ ${pred}.`;
  return {
    question,
    visual: emoji,
    answer: be,
    options: shuffle(rng, ['am', 'is', 'are']),
    key: question,
  };
};

const NEAR_FAR_THINGS: readonly (readonly [string, string, string])[] = [
  ['ball', 'balls', '⚽'],
  ['book', 'books', '📘'],
  ['pencil', 'pencils', '✏️'],
  ['cap', 'caps', '🧢'],
  ['kite', 'kites', '🪁'],
  ['shoe', 'shoes', '👟'],
  ['flower', 'flowers', '🌸'],
  ['cup', 'cups', '☕'],
  ['teddy bear', 'teddy bears', '🧸'],
  ['balloon', 'balloons', '🎈'],
  ['apple', 'apples', '🍎'],
  ['bag', 'bags', '🎒'],
];

const engThisThese: Gen = (rng) => {
  const [one, many, e] = pickRandom(rng, NEAR_FAR_THINGS);
  const near = rng() < 0.5;
  const plural = rng() < 0.5;
  const answer = near ? (plural ? 'These' : 'This') : plural ? 'Those' : 'That';
  const question = plural
    ? `___ are ${near ? 'my' : 'your'} ${many}. (many, ${near ? 'near' : 'far'})`
    : `___ is ${near ? 'my' : 'your'} ${one}. (one, ${near ? 'near' : 'far'})`;
  const things = plural ? `${e}${e}${e}` : e;
  return {
    question,
    visual: near ? `👋${things}` : `👉 … ${things}`,
    answer,
    options: shuffle(rng, ['This', 'That', 'These', 'Those']),
    key: question,
  };
};

const PRONOUN_ROWS: readonly (readonly [string, 'He' | 'She' | 'It' | 'They', string])[] = [
  ['Ravi', 'He', '👦'],
  ['Aman', 'He', '👦'],
  ['Kabir', 'He', '👦'],
  ['Arjun', 'He', '👦'],
  ['my father', 'He', '👨'],
  ['Riya', 'She', '👧'],
  ['Meera', 'She', '👧'],
  ['Sara', 'She', '👧'],
  ['Diya', 'She', '👧'],
  ['my mother', 'She', '👩'],
  ['the puppy', 'It', '🐶'],
  ['the kitten', 'It', '🐱'],
  ['the kite', 'It', '🪁'],
  ['the ball', 'It', '⚽'],
  ['Ravi and Riya', 'They', '👦👧'],
  ['the birds', 'They', '🐦🐦'],
  ['my friends', 'They', '🧒🧒'],
  ['the children', 'They', '🧒🧒🧒'],
];

const engPronouns: Gen = (rng) => {
  const [who, pronoun, emoji] = pickRandom(rng, PRONOUN_ROWS);
  const options = shuffle(rng, ['He', 'She', 'It', 'They']);
  if (rng() < 0.5) {
    const question = `Which word can we use for “${who}”?`;
    return { question, visual: emoji, answer: pronoun, options, key: question };
  }
  const be = pronoun === 'They' ? 'are' : 'is';
  const Who = who.charAt(0).toUpperCase() + who.slice(1);
  const question = `${Who} ${be} in the garden. ___ ${be} very happy.`;
  return { question, visual: emoji, answer: pronoun, options, key: question };
};

// Word-class pools avoid words that are commonly two classes at once.
const NAMING_WORDS = [
  'APPLE',
  'TABLE',
  'PENCIL',
  'SCHOOL',
  'TREE',
  'RIVER',
  'DOCTOR',
  'BAG',
  'HOUSE',
  'BOOK',
  'GARDEN',
  'MANGO',
  'CHAIR',
  'TEACHER',
  'COW',
  'BUS',
  'FLOWER',
  'WINDOW',
];
const ACTION_WORDS = [
  'EAT',
  'SIT',
  'WRITE',
  'SING',
  'CLIMB',
  'BRING',
  'GIVE',
  'SWIM',
  'SLEEP',
  'READ',
];
const DESCRIBING_WORDS = [
  'BIG',
  'TALL',
  'HAPPY',
  'SOFT',
  'SWEET',
  'LITTLE',
  'ROUND',
  'BEAUTIFUL',
  'TINY',
  'SHINY',
  'ANGRY',
  'SMALL',
  'DIRTY',
  'WET',
  'HEAVY',
];
const DOING_PICTURES: readonly (readonly [string, string])[] = [
  ['🏊', 'SWIMMING'],
  ['📖', 'READING'],
  ['✍️', 'WRITING'],
  ['😴', 'SLEEPING'],
  ['🎤', 'SINGING'],
  ['💃', 'DANCING'],
  ['🏃', 'RUNNING'],
  ['🧗', 'CLIMBING'],
  ['😂', 'LAUGHING'],
  ['😢', 'CRYING'],
  ['🧑‍🍳', 'COOKING'],
  ['🎨', 'PAINTING'],
  ['🚴', 'CYCLING'],
];

const engNamingWords: Gen = (rng) =>
  oneOf(rng, 'Which is a NAMING word?', '🏷️', NAMING_WORDS, [...ACTION_WORDS, ...DESCRIBING_WORDS]);

const engActionWords: Gen = (rng) => {
  if (rng() < 0.5) {
    const [emoji, doing] = pickRandom(rng, DOING_PICTURES);
    return mcq(
      rng,
      'What is the child doing?',
      emoji,
      doing,
      DOING_PICTURES.map(([, d]) => d),
    );
  }
  return oneOf(rng, 'Which is an ACTION word?', '🏃', ACTION_WORDS, [
    ...NAMING_WORDS,
    ...DESCRIBING_WORDS,
  ]);
};

const PHRASES: readonly (readonly [string, string, string])[] = [
  ['RED', 'BALL', '🔴'],
  ['TALL', 'TREE', '🌳'],
  ['SWEET', 'MANGO', '🥭'],
  ['SOFT', 'PILLOW', '🛏️'],
  ['LITTLE', 'KITTEN', '🐱'],
  ['BIG', 'ELEPHANT', '🐘'],
  ['HAPPY', 'GIRL', '😊'],
  ['COLD', 'WATER', '💧'],
  ['ROUND', 'PLATE', '🍽️'],
  ['SHINY', 'STAR', '⭐'],
  ['BLUE', 'SKY', '🌤️'],
  ['HOT', 'TEA', '☕'],
];

const engDescribingWords: Gen = (rng) => {
  if (rng() < 0.5) {
    const [adj, noun, emoji] = pickRandom(rng, PHRASES);
    const filler = shuffle(
      rng,
      [...NAMING_WORDS, ...ACTION_WORDS].filter((w) => w !== noun),
    ).slice(0, 2);
    const question = `Pick the describing word: “the ${adj.toLowerCase()} ${noun.toLowerCase()}”`;
    return {
      question,
      visual: emoji,
      answer: adj,
      options: shuffle(rng, [adj, noun, ...filler]),
      key: question,
    };
  }
  return oneOf(rng, 'Which is a DESCRIBING word?', '✨', DESCRIBING_WORDS, [
    ...NAMING_WORDS,
    ...ACTION_WORDS,
  ]);
};

const COLOUR_OF: readonly (readonly [string, string, string])[] = [
  ['a banana', 'YELLOW', '🍌'],
  ['grass', 'GREEN', '🌿'],
  ['milk', 'WHITE', '🥛'],
  ['a carrot', 'ORANGE', '🥕'],
  ['a tomato', 'RED', '🍅'],
  ['a leaf', 'GREEN', '🍃'],
  ['chocolate', 'BROWN', '🍫'],
  ['the sun', 'YELLOW', '☀️'],
  ['a brinjal', 'PURPLE', '🍆'],
  ['a frog', 'GREEN', '🐸'],
  ['an elephant', 'GREY', '🐘'],
  ['a pumpkin', 'ORANGE', '🎃'],
  ['the sea', 'BLUE', '🌊'],
  ['a strawberry', 'RED', '🍓'],
  ['a lemon', 'YELLOW', '🍋'],
  ['a parrot', 'GREEN', '🦜'],
  ['a cloud', 'WHITE', '☁️'],
  ['a pig', 'PINK', '🐷'],
  ['coal', 'BLACK', '⚫'],
  ['a crow', 'BLACK', '🐦‍⬛'],
];
const COLOUR_MIX: readonly (readonly [string, string, string])[] = [
  ['RED', 'YELLOW', 'ORANGE'],
  ['BLUE', 'YELLOW', 'GREEN'],
  ['RED', 'BLUE', 'PURPLE'],
  ['RED', 'WHITE', 'PINK'],
  ['BLACK', 'WHITE', 'GREY'],
];
const COLOURS = [
  'RED',
  'BLUE',
  'GREEN',
  'YELLOW',
  'ORANGE',
  'PURPLE',
  'PINK',
  'BROWN',
  'BLACK',
  'WHITE',
  'GREY',
];

const engColours: Gen = (rng) => {
  if (rng() < 0.25) {
    const [a, b, c] = pickRandom(rng, COLOUR_MIX);
    return mcq(
      rng,
      `${a} + ${b} makes which colour?`,
      '🎨',
      c,
      COLOURS.filter((x) => x !== a && x !== b),
    );
  }
  const [thing, colour, emoji] = pickRandom(rng, COLOUR_OF);
  return mcq(rng, `What colour is ${thing}?`, emoji, colour, COLOURS);
};

const SENTENCES = [
  'I like to play',
  'The cat is black',
  'We go to school',
  'The sun is hot',
  'My mother is kind',
  'Birds can fly',
  'I have a red ball',
  'The dog can run fast',
  'She is my sister',
  'Fish live in water',
  'I love my family',
  'The bus is yellow',
  'He reads a book',
  'The baby is sleeping',
  'It is a big tree',
  'Cows give us milk',
  'I drink milk every day',
  'We play in the park',
  'The moon is bright',
  'I can ride a bike',
  'My bag is blue',
  'The bird is in the nest',
  'Ducks can swim',
  'I wash my hands',
  'The girl has a kite',
  'We sing a song',
  'The ball is round',
  'My father is a doctor',
  'The tree is very tall',
  'Rani likes sweet mangoes',
];

function asSentence(words: readonly string[]): string {
  const text = words.map((w) => (w === 'I' ? w : w.toLowerCase())).join(' ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

const engSentenceOrder: Gen = (rng) => {
  const words = pickRandom(rng, SENTENCES).split(' ');
  const first = words[0]!;
  const last = words[words.length - 1]!;
  const correct = asSentence(words);
  const wrong = new Set<string>();
  for (let t = 0; t < 60 && wrong.size < 3; t += 1) {
    const perm = shuffle(rng, words);
    // A clearly wrong order: different first AND last word.
    if (perm[0] !== first && perm[perm.length - 1] !== last) wrong.add(asSentence(perm));
  }
  wrong.delete(correct);
  const question = 'Put the words in order. Which sentence is correct?';
  const visual = shuffle(rng, words)
    .map((w) => (w === 'I' ? w : w.toLowerCase()))
    .join('  /  ');
  return {
    question,
    visual,
    answer: correct,
    options: shuffle(rng, [correct, ...wrong]),
    key: `${question}||${correct}`,
  };
};

const PUNCT = {
  stop: 'Full stop (.)',
  ask: 'Question mark (?)',
  wow: 'Exclamation mark (!)',
  comma: 'Comma (,)',
} as const;
const TELLING = [
  'I have a red ball',
  'The sun is hot',
  'My name is Meera',
  'We go to school',
  'The dog is sleeping',
  'I like mangoes',
  'Ravi has a new bag',
];
const ASKING = [
  'What is your name',
  'Where is my bag',
  'Can you sing',
  'Do you like milk',
  'How old are you',
  'Is it raining',
  'Who is your teacher',
];
const EXCLAIMING = [
  'What a big cake',
  'Hurray, we won',
  'Ouch, it hurts',
  'Wow, what a tall tree',
  'Oh no, I fell down',
];
const NAMES_LOWER = ['ravi', 'meera', 'india', 'delhi', 'monday', 'sunday', 'january', 'diwali'];
const COMMON_LOWER = ['apple', 'school', 'table', 'pencil', 'garden', 'river', 'teacher', 'kite'];

const engPunctuation: Gen = (rng) => {
  if (rng() < 0.3) {
    return oneOf(
      rng,
      'Which word should begin with a CAPITAL letter?',
      '🔠',
      NAMES_LOWER,
      COMMON_LOWER,
    );
  }
  const kind = randomInt(rng, 0, 2);
  const [pool, answer] =
    kind === 0 ? [TELLING, PUNCT.stop] : kind === 1 ? [ASKING, PUNCT.ask] : [EXCLAIMING, PUNCT.wow];
  const s = pickRandom(rng, pool);
  return mcq(rng, 'Which mark ends this sentence?', `${s} ___`, answer, Object.values(PUNCT));
};

const SPELL_WORDS: readonly (readonly [string, string])[] = [
  ['APPLE', '🍎'],
  ['BANANA', '🍌'],
  ['MANGO', '🥭'],
  ['ORANGE', '🍊'],
  ['TIGER', '🐯'],
  ['MONKEY', '🐒'],
  ['RABBIT', '🐰'],
  ['ELEPHANT', '🐘'],
  ['FLOWER', '🌸'],
  ['SCHOOL', '🏫'],
  ['HOUSE', '🏠'],
  ['PENCIL', '✏️'],
  ['CHAIR', '🪑'],
  ['WATER', '💧'],
  ['TRAIN', '🚂'],
  ['CLOCK', '⏰'],
  ['BOOK', '📘'],
  ['TREE', '🌳'],
  ['CARROT', '🥕'],
  ['HORSE', '🐴'],
  ['SNAKE', '🐍'],
  ['PARROT', '🦜'],
  ['SPOON', '🥄'],
  ['CANDLE', '🕯️'],
  ['CLOUD', '☁️'],
  ['STAR', '⭐'],
  ['MOON', '🌙'],
];
const VOWEL_SWAP: Record<string, string> = { A: 'E', E: 'I', I: 'E', O: 'U', U: 'O' };

/** Plausible misspellings: swap, drop, double, or change a vowel. */
function misspell(rng: Rng, word: string): string {
  const i = randomInt(rng, 0, word.length - 1);
  const kind = randomInt(rng, 0, 3);
  const chars = word.split('');
  if (kind === 0 && i < word.length - 1) {
    [chars[i], chars[i + 1]] = [chars[i + 1]!, chars[i]!];
  } else if (kind === 1 && word.length > 3) {
    chars.splice(i, 1);
  } else if (kind === 2) {
    chars.splice(i, 0, chars[i]!);
  } else {
    const v = chars.findIndex((c, k) => k >= i && VOWEL_SWAP[c]);
    const at = v >= 0 ? v : chars.findIndex((c) => VOWEL_SWAP[c]);
    if (at >= 0) chars[at] = VOWEL_SWAP[chars[at]!]!;
  }
  return chars.join('');
}

const engSpelling: Gen = (rng) => {
  const [word, emoji] = pickRandom(rng, SPELL_WORDS);
  const wrong = new Set<string>();
  for (let t = 0; t < 40 && wrong.size < 3; t += 1) {
    const w = misspell(rng, word);
    if (w !== word) wrong.add(w);
  }
  const question = 'Which spelling is correct?';
  return {
    question,
    visual: emoji,
    answer: word,
    options: shuffle(rng, [word, ...wrong]),
    key: `${question}||${word}`,
  };
};

// ═════════════════════════════════════════════════════════════════════════
// HINDI
// ═════════════════════════════════════════════════════════════════════════

/** Hindi questions read their own text aloud (never the answer). */
function hi(item: GeneratedItem): GeneratedItem {
  return { ...item, speakText: speakable(item.question), speakLang: 'hi-IN' };
}

export const HINDI_NUMBER_NAMES: readonly string[] = [
  'शून्य',
  'एक',
  'दो',
  'तीन',
  'चार',
  'पाँच',
  'छह',
  'सात',
  'आठ',
  'नौ',
  'दस',
  'ग्यारह',
  'बारह',
  'तेरह',
  'चौदह',
  'पंद्रह',
  'सोलह',
  'सत्रह',
  'अठारह',
  'उन्नीस',
  'बीस',
  'इक्कीस',
  'बाईस',
  'तेईस',
  'चौबीस',
  'पच्चीस',
  'छब्बीस',
  'सत्ताईस',
  'अट्ठाईस',
  'उनतीस',
  'तीस',
  'इकतीस',
  'बत्तीस',
  'तैंतीस',
  'चौंतीस',
  'पैंतीस',
  'छत्तीस',
  'सैंतीस',
  'अड़तीस',
  'उनतालीस',
  'चालीस',
  'इकतालीस',
  'बयालीस',
  'तैंतालीस',
  'चवालीस',
  'पैंतालीस',
  'छियालीस',
  'सैंतालीस',
  'अड़तालीस',
  'उनचास',
  'पचास',
  'इक्यावन',
  'बावन',
  'तिरपन',
  'चौवन',
  'पचपन',
  'छप्पन',
  'सत्तावन',
  'अट्ठावन',
  'उनसठ',
  'साठ',
  'इकसठ',
  'बासठ',
  'तिरसठ',
  'चौंसठ',
  'पैंसठ',
  'छियासठ',
  'सड़सठ',
  'अड़सठ',
  'उनहत्तर',
  'सत्तर',
  'इकहत्तर',
  'बहत्तर',
  'तिहत्तर',
  'चौहत्तर',
  'पचहत्तर',
  'छिहत्तर',
  'सतहत्तर',
  'अठहत्तर',
  'उन्यासी',
  'अस्सी',
  'इक्यासी',
  'बयासी',
  'तिरासी',
  'चौरासी',
  'पचासी',
  'छियासी',
  'सत्तासी',
  'अट्ठासी',
  'नवासी',
  'नब्बे',
  'इक्यानवे',
  'बानवे',
  'तिरानवे',
  'चौरानवे',
  'पचानवे',
  'छियानवे',
  'सत्तानवे',
  'अट्ठानवे',
  'निन्यानवे',
  'सौ',
];

/** Native-script digits: Devanagari ० (U+0966), Kannada ೦ (U+0CE6). */
function toScriptDigits(n: number, zero: number): string {
  return String(n)
    .split('')
    .map((d) => String.fromCharCode(zero + Number(d)))
    .join('');
}
export const toDevanagariDigits = (n: number) => toScriptDigits(n, 0x0966);
export const toKannadaDigits = (n: number) => toScriptDigits(n, 0x0ce6);

/** Confusable neighbours of n within [min, max]: ±1, ±2, ±10, digit swap. */
function neighbours(n: number, min: number, max: number): number[] {
  const c = new Set([n + 1, n - 1, n + 2, n - 2, n + 10, n - 10]);
  if (n >= 10 && n <= 99 && n % 10 !== 0) c.add((n % 10) * 10 + Math.floor(n / 10));
  return [...c].filter((x) => x !== n && x >= min && x <= max);
}

const hinNumbers: Gen = (rng) => {
  const n = randomInt(rng, 1, 100);
  const near = neighbours(n, 1, 100);
  const mode = randomInt(rng, 0, 2);
  if (mode === 0) {
    const item = mcq(
      rng,
      `"${HINDI_NUMBER_NAMES[n]}" कितना होता है?`,
      '🔢',
      String(n),
      near.map(String),
    );
    return hi(item);
  }
  if (mode === 1) {
    return mcq(
      rng,
      `${n} को हिंदी में क्या कहते हैं?`,
      String(n),
      HINDI_NUMBER_NAMES[n]!,
      near.map((x) => HINDI_NUMBER_NAMES[x]!),
    );
  }
  return mcq(
    rng,
    `${n} को हिंदी अंकों में कैसे लिखते हैं?`,
    String(n),
    toDevanagariDigits(n),
    near.map(toDevanagariDigits),
  );
};

const HINDI_DAYS = ['सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार', 'रविवार'];
const ENGLISH_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const HINDI_MONTHS = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
];

const hinDays: Gen = (rng) => {
  const mode = randomInt(rng, 0, 3);
  if (mode <= 1) {
    const list = rng() < 0.6 ? HINDI_DAYS : HINDI_MONTHS;
    const i = randomInt(rng, 0, list.length - 1);
    const after = mode === 0;
    const answer = list[(i + (after ? 1 : list.length - 1)) % list.length]!;
    const what = list === HINDI_DAYS ? 'दिन' : 'महीना';
    return hi(
      mcq(
        rng,
        `${list[i]} के ${after ? 'बाद' : 'पहले'} कौन-सा ${what} आता है?`,
        '📅',
        answer,
        list.filter((x) => x !== list[i]),
      ),
    );
  }
  if (mode === 2) {
    const i = randomInt(rng, 0, 6);
    return mcq(
      rng,
      `"${ENGLISH_DAYS[i]}" को हिंदी में क्या कहते हैं?`,
      '📅',
      HINDI_DAYS[i]!,
      HINDI_DAYS,
    );
  }
  const i = randomInt(rng, 0, 6);
  return mcq(
    rng,
    `"${HINDI_DAYS[i]}" को अंग्रेज़ी में क्या कहते हैं?`,
    '📅',
    ENGLISH_DAYS[i]!,
    ENGLISH_DAYS,
  );
};

const HINDI_OPPOSITES: readonly (readonly [string, string])[] = [
  ['बड़ा', 'छोटा'],
  ['गरम', 'ठंडा'],
  ['दिन', 'रात'],
  ['ऊपर', 'नीचे'],
  ['अंदर', 'बाहर'],
  ['सुबह', 'शाम'],
  ['आना', 'जाना'],
  ['हँसना', 'रोना'],
  ['मोटा', 'पतला'],
  ['काला', 'सफ़ेद'],
  ['अच्छा', 'बुरा'],
  ['सच', 'झूठ'],
  ['आगे', 'पीछे'],
  ['सुख', 'दुख'],
  ['नया', 'पुराना'],
  ['जीत', 'हार'],
  ['दूर', 'पास'],
  ['भारी', 'हल्का'],
  ['गीला', 'सूखा'],
  ['ज़्यादा', 'कम'],
  ['मीठा', 'कड़वा'],
  ['उठना', 'बैठना'],
  ['अमीर', 'गरीब'],
  ['खुला', 'बंद'],
  ['दायाँ', 'बायाँ'],
  ['आसान', 'कठिन'],
  ['देना', 'लेना'],
  ['खरीदना', 'बेचना'],
  ['तेज़', 'धीमा'],
  ['साफ़', 'गंदा'],
  ['शुरू', 'अंत'],
  ['धूप', 'छाँव'],
];
const HINDI_OPPOSITE_WORDS = HINDI_OPPOSITES.flat();

const hinOpposites: Gen = (rng) => {
  const pair = pickRandom(rng, HINDI_OPPOSITES);
  const [w, ans] = rng() < 0.5 ? pair : ([pair[1], pair[0]] as const);
  return hi(
    mcq(
      rng,
      `${w} का विलोम शब्द है:`,
      `${w} ↔️ ?`,
      ans,
      HINDI_OPPOSITE_WORDS.filter((x) => x !== w),
    ),
  );
};

const HINDI_GENDER: readonly (readonly [string, string, string])[] = [
  ['लड़का', 'लड़की', '🧒'],
  ['राजा', 'रानी', '👑'],
  ['घोड़ा', 'घोड़ी', '🐴'],
  ['शेर', 'शेरनी', '🦁'],
  ['मोर', 'मोरनी', '🦚'],
  ['दादा', 'दादी', '🧓'],
  ['नाना', 'नानी', '🧓'],
  ['चाचा', 'चाची', '🧑'],
  ['मामा', 'मामी', '🧑'],
  ['बेटा', 'बेटी', '🧒'],
  ['भाई', 'बहन', '🧒'],
  ['पिता', 'माता', '👪'],
  ['बकरा', 'बकरी', '🐐'],
  ['बंदर', 'बंदरिया', '🐒'],
  ['चूहा', 'चुहिया', '🐭'],
  ['हाथी', 'हथिनी', '🐘'],
  ['ऊँट', 'ऊँटनी', '🐫'],
  ['नाग', 'नागिन', '🐍'],
  ['धोबी', 'धोबिन', '👕'],
  ['माली', 'मालिन', '🌻'],
  ['अध्यापक', 'अध्यापिका', '🧑‍🏫'],
  ['देव', 'देवी', '🙏'],
  ['पुत्र', 'पुत्री', '🧒'],
  ['मुर्गा', 'मुर्गी', '🐓'],
  ['नर्तक', 'नर्तकी', '💃'],
];

const hinGender: Gen = (rng) => {
  const row = pickRandom(rng, HINDI_GENDER);
  const [m, f, e] = row;
  const mode = randomInt(rng, 0, 2);
  if (mode === 0) {
    const others = HINDI_GENDER.filter((r) => r !== row).map((r) => r[1]);
    return hi(
      mcq(rng, `${m} का स्त्रीलिंग शब्द है:`, e, f, [m, ...shuffle(rng, others).slice(0, 4)]),
    );
  }
  if (mode === 1) {
    const others = HINDI_GENDER.filter((r) => r !== row).map((r) => r[0]);
    return hi(
      mcq(rng, `${f} का पुल्लिंग शब्द है:`, e, m, [f, ...shuffle(rng, others).slice(0, 4)]),
    );
  }
  const fem = rng() < 0.5;
  const question = `${fem ? f : m} ___ है।`;
  const answer = fem ? 'स्त्रीलिंग' : 'पुल्लिंग';
  return hi({
    question,
    visual: e,
    answer,
    options: shuffle(rng, ['पुल्लिंग', 'स्त्रीलिंग']),
    key: question,
  });
};

const HINDI_PLURALS: readonly (readonly [string, string])[] = [
  ['लड़का', 'लड़के'],
  ['कपड़ा', 'कपड़े'],
  ['केला', 'केले'],
  ['कमरा', 'कमरे'],
  ['घोड़ा', 'घोड़े'],
  ['बच्चा', 'बच्चे'],
  ['पत्ता', 'पत्ते'],
  ['तोता', 'तोते'],
  ['बस्ता', 'बस्ते'],
  ['लड़की', 'लड़कियाँ'],
  ['नदी', 'नदियाँ'],
  ['रोटी', 'रोटियाँ'],
  ['चिड़िया', 'चिड़ियाँ'],
  ['गुड़िया', 'गुड़ियाँ'],
  ['कुर्सी', 'कुर्सियाँ'],
  ['टोपी', 'टोपियाँ'],
  ['खिड़की', 'खिड़कियाँ'],
  ['किताब', 'किताबें'],
  ['आँख', 'आँखें'],
  ['रात', 'रातें'],
  ['गाय', 'गायें'],
  ['बहन', 'बहनें'],
  ['सड़क', 'सड़कें'],
  ['कलम', 'कलमें'],
  ['दीवार', 'दीवारें'],
  ['माला', 'मालाएँ'],
  ['कविता', 'कविताएँ'],
];

const hinPlural: Gen = (rng) => {
  const row = pickRandom(rng, HINDI_PLURALS);
  const [s, p] = row;
  const rest = HINDI_PLURALS.filter((r) => r !== row);
  if (rng() < 0.7) {
    return hi(
      mcq(rng, `${s} का बहुवचन है:`, '1️⃣→🔢', p, [
        s,
        ...shuffle(rng, rest)
          .slice(0, 3)
          .map((r) => r[1]),
      ]),
    );
  }
  return hi(
    mcq(rng, `${p} का एकवचन है:`, '🔢→1️⃣', s, [
      p,
      ...shuffle(rng, rest)
        .slice(0, 3)
        .map((r) => r[0]),
    ]),
  );
};

interface HindiWord {
  e: string;
  hi: string;
  en: string;
  bird?: boolean;
}
const HINDI_ANIMALS: readonly HindiWord[] = [
  { e: '🐄', hi: 'गाय', en: 'Cow' },
  { e: '🐘', hi: 'हाथी', en: 'Elephant' },
  { e: '🦁', hi: 'शेर', en: 'Lion' },
  { e: '🐯', hi: 'बाघ', en: 'Tiger' },
  { e: '🐶', hi: 'कुत्ता', en: 'Dog' },
  { e: '🐱', hi: 'बिल्ली', en: 'Cat' },
  { e: '🐴', hi: 'घोड़ा', en: 'Horse' },
  { e: '🐐', hi: 'बकरी', en: 'Goat' },
  { e: '🐰', hi: 'खरगोश', en: 'Rabbit' },
  { e: '🐭', hi: 'चूहा', en: 'Mouse' },
  { e: '🐫', hi: 'ऊँट', en: 'Camel' },
  { e: '🦌', hi: 'हिरण', en: 'Deer' },
  { e: '🐻', hi: 'भालू', en: 'Bear' },
  { e: '🐵', hi: 'बंदर', en: 'Monkey' },
  { e: '🦊', hi: 'लोमड़ी', en: 'Fox' },
  { e: '🐸', hi: 'मेंढक', en: 'Frog' },
  { e: '🐍', hi: 'साँप', en: 'Snake' },
  { e: '🐢', hi: 'कछुआ', en: 'Tortoise' },
  { e: '🐟', hi: 'मछली', en: 'Fish' },
  { e: '🦜', hi: 'तोता', en: 'Parrot', bird: true },
  { e: '🦚', hi: 'मोर', en: 'Peacock', bird: true },
  { e: '🦆', hi: 'बत्तख', en: 'Duck', bird: true },
  { e: '🐓', hi: 'मुर्गा', en: 'Rooster', bird: true },
  { e: '🦉', hi: 'उल्लू', en: 'Owl', bird: true },
  { e: '🕊️', hi: 'कबूतर', en: 'Pigeon', bird: true },
  { e: '🦅', hi: 'चील', en: 'Kite (bird)', bird: true },
];

const hinAnimals: Gen = (rng) => {
  const mode = randomInt(rng, 0, 2);
  if (mode === 2) {
    const birds = HINDI_ANIMALS.filter((a) => a.bird).map((a) => `${a.e} ${a.hi}`);
    const beasts = HINDI_ANIMALS.filter((a) => !a.bird).map((a) => `${a.e} ${a.hi}`);
    return hi(oneOf(rng, 'इनमें से पक्षी कौन-सा है?', '🪶', birds, beasts));
  }
  const a = pickRandom(rng, HINDI_ANIMALS);
  if (mode === 0) {
    return mcq(
      rng,
      'चित्र देखकर पहचानो:',
      a.e,
      `${a.hi} (${a.en})`,
      HINDI_ANIMALS.map((x) => `${x.hi} (${x.en})`),
    );
  }
  return mcq(
    rng,
    `"${a.en}" को हिंदी में क्या कहते हैं?`,
    a.e,
    a.hi,
    HINDI_ANIMALS.map((x) => x.hi),
  );
};

const HINDI_FRUITS: readonly HindiWord[] = [
  { e: '🍎', hi: 'सेब', en: 'Apple' },
  { e: '🍌', hi: 'केला', en: 'Banana' },
  { e: '🥭', hi: 'आम', en: 'Mango' },
  { e: '🍇', hi: 'अंगूर', en: 'Grapes' },
  { e: '🍊', hi: 'संतरा', en: 'Orange' },
  { e: '🍉', hi: 'तरबूज़', en: 'Watermelon' },
  { e: '🍍', hi: 'अनानास', en: 'Pineapple' },
  { e: '🍐', hi: 'नाशपाती', en: 'Pear' },
  { e: '🍒', hi: 'चेरी', en: 'Cherry' },
  { e: '🥥', hi: 'नारियल', en: 'Coconut' },
];
const HINDI_VEG: readonly HindiWord[] = [
  { e: '🥕', hi: 'गाजर', en: 'Carrot' },
  { e: '🥔', hi: 'आलू', en: 'Potato' },
  { e: '🧅', hi: 'प्याज़', en: 'Onion' },
  { e: '🍆', hi: 'बैंगन', en: 'Brinjal' },
  { e: '🥒', hi: 'खीरा', en: 'Cucumber' },
  { e: '🌶️', hi: 'मिर्च', en: 'Chilli' },
  { e: '🌽', hi: 'मक्का', en: 'Corn' },
];

const hinFruitsVeg: Gen = (rng) => {
  const mode = randomInt(rng, 0, 2);
  if (mode === 2) {
    const fruits = HINDI_FRUITS.map((x) => `${x.e} ${x.hi}`);
    const veg = HINDI_VEG.filter((x) => x.en !== 'Corn').map((x) => `${x.e} ${x.hi}`);
    return rng() < 0.5
      ? hi(oneOf(rng, 'इनमें से फल कौन-सा है?', '🧺', fruits, veg))
      : hi(oneOf(rng, 'इनमें से सब्ज़ी कौन-सी है?', '🧺', veg, fruits));
  }
  const isFruit = mode === 0;
  const list = isFruit ? HINDI_FRUITS : HINDI_VEG;
  const x = pickRandom(rng, list);
  return mcq(
    rng,
    isFruit ? 'चित्र देखकर फल पहचानो:' : 'चित्र देखकर सब्ज़ी पहचानो:',
    x.e,
    `${x.hi} (${x.en})`,
    list.map((y) => `${y.hi} (${y.en})`),
  );
};

const HINDI_VERBS: readonly (readonly [string, string])[] = [
  ['🏃', 'दौड़ना'],
  ['🏊', 'तैरना'],
  ['📖', 'पढ़ना'],
  ['✍️', 'लिखना'],
  ['🎤', 'गाना'],
  ['💃', 'नाचना'],
  ['😴', 'सोना'],
  ['😂', 'हँसना'],
  ['😢', 'रोना'],
  ['🧗', 'चढ़ना'],
  ['🚶', 'चलना'],
  ['🥤', 'पीना'],
  ['⚽', 'खेलना'],
];
const HINDI_NOUNS = [
  'किताब',
  'घर',
  'पेड़',
  'कलम',
  'गाय',
  'स्कूल',
  'फूल',
  'पानी',
  'मेज़',
  'आम',
  'बस',
];
const HINDI_ADJECTIVES = [
  'लाल',
  'मीठा',
  'बड़ा',
  'सुंदर',
  'मोटा',
  'ठंडा',
  'अच्छा',
  'लंबा',
  'नया',
  'गोल',
  'हरा',
  'खट्टा',
];
const HINDI_VERB_WORDS = ['दौड़ना', 'तैरना', 'पढ़ना', 'लिखना', 'नाचना', 'हँसना', 'खेलना', 'चलना'];

const hinActionWords: Gen = (rng) => {
  if (rng() < 0.6) {
    const [emoji, verb] = pickRandom(rng, HINDI_VERBS);
    return hi(
      mcq(
        rng,
        'चित्र में कौन-सा काम हो रहा है?',
        emoji,
        verb,
        HINDI_VERBS.map(([, v]) => v),
      ),
    );
  }
  return hi(
    oneOf(
      rng,
      'इनमें से क्रिया (काम बताने वाला शब्द) कौन-सा है?',
      '🏃',
      HINDI_VERB_WORDS,
      HINDI_NOUNS,
    ),
  );
};

const HINDI_PHRASES: readonly (readonly [string, string, string])[] = [
  ['लाल', 'सेब', '🍎'],
  ['हरा', 'पत्ता', '🍃'],
  ['काली', 'गाय', '🐄'],
  ['सुंदर', 'फूल', '🌸'],
  ['बड़ा', 'हाथी', '🐘'],
  ['छोटी', 'चिड़िया', '🐦'],
  ['ठंडा', 'पानी', '💧'],
  ['गरम', 'दूध', '🥛'],
  ['लंबा', 'पेड़', '🌳'],
  ['मोटा', 'भालू', '🐻'],
  ['नया', 'बस्ता', '🎒'],
  ['गोल', 'गेंद', '⚽'],
  ['ऊँचा', 'पहाड़', '⛰️'],
  ['पीला', 'केला', '🍌'],
  ['खट्टा', 'नींबू', '🍋'],
  ['सफ़ेद', 'बादल', '☁️'],
  ['तेज़', 'घोड़ा', '🐴'],
];

const hinVisheshan: Gen = (rng) => {
  if (rng() < 0.6) {
    const [adj, noun, emoji] = pickRandom(rng, HINDI_PHRASES);
    const filler = shuffle(
      rng,
      HINDI_NOUNS.filter((n) => n !== noun),
    ).slice(0, 2);
    const question = `"${adj} ${noun}" में विशेषण शब्द कौन-सा है?`;
    return hi({
      question,
      visual: emoji,
      answer: adj,
      options: shuffle(rng, [adj, noun, ...filler]),
      key: question,
    });
  }
  return hi(
    oneOf(
      rng,
      'इनमें से विशेषण (कैसा? बताने वाला शब्द) कौन-सा है?',
      '✨',
      HINDI_ADJECTIVES,
      HINDI_NOUNS,
    ),
  );
};

// मैं पढ़ता हूँ · तुम पढ़ते हो · वह पढ़ता है · हम पढ़ते हैं — the verb
// ending decides the pronoun, so exactly one option is right.
const SARVANAM_FORMS = [
  { p: 'मैं', end: 'ता हूँ' },
  { p: 'तुम', end: 'ते हो' },
  { p: 'वह', end: 'ता है' },
  { p: 'हम', end: 'ते हैं' },
] as const;
const SARVANAM_ACTS: readonly (readonly [string, string, string])[] = [
  ['किताब', 'पढ़', '📖'],
  ['गेंद से', 'खेल', '⚽'],
  ['चिट्ठी', 'लिख', '✉️'],
  ['आम', 'खा', '🥭'],
  ['स्कूल', 'जा', '🏫'],
  ['गाना', 'गा', '🎤'],
  ['पार्क में', 'दौड़', '🏃'],
  ['दूध', 'पी', '🥛'],
];
const PRONOUNS_HI = ['मैं', 'तुम', 'वह', 'हम', 'यह', 'वे', 'आप'];

const hinSarvanam: Gen = (rng) => {
  if (rng() < 0.25) {
    return hi(oneOf(rng, 'इनमें से सर्वनाम कौन-सा है?', '👉', PRONOUNS_HI, HINDI_NOUNS));
  }
  const form = pickRandom(rng, SARVANAM_FORMS);
  const [obj, stem, emoji] = pickRandom(rng, SARVANAM_ACTS);
  const question = `___ ${obj} ${stem}${form.end}।`;
  return hi({
    question,
    visual: emoji,
    answer: form.p,
    options: shuffle(
      rng,
      SARVANAM_FORMS.map((f) => f.p),
    ),
    key: question,
  });
};

const HINDI_SENTENCES = [
  'राम आम खाता है',
  'सीता गाना गाती है',
  'गाय घास खाती है',
  'मैं स्कूल जाता हूँ',
  'चिड़िया आसमान में उड़ती है',
  'बच्चे पार्क में खेलते हैं',
  'माँ खाना बनाती है',
  'मछली पानी में तैरती है',
  'हम किताब पढ़ते हैं',
  'बिल्ली दूध पीती है',
  'पापा दफ़्तर जाते हैं',
  'मोर जंगल में नाचता है',
  'मैं दूध पीता हूँ',
  'बच्चे गेंद से खेलते हैं',
  'दादी कहानी सुनाती है',
  'किसान खेत में काम करता है',
  'घोड़ा तेज़ दौड़ता है',
  'हम रोज़ नहाते हैं',
  'तोता हरी मिर्च खाता है',
  'मीना चित्र बनाती है',
  'सूरज सुबह निकलता है',
  'मेंढक पानी में कूदता है',
  'बंदर पेड़ पर चढ़ता है',
  'मैं अपना बस्ता उठाता हूँ',
];

const hinSentenceOrder: Gen = (rng) => {
  const words = pickRandom(rng, HINDI_SENTENCES).split(' ');
  const last = words[words.length - 1]!;
  const correct = `${words.join(' ')}।`;
  const wrong = new Set<string>();
  // Hindi word order is flexible, but a sentence never ends before its
  // है/हैं/हूँ — so only orders that move the ending are clearly wrong.
  for (let t = 0; t < 60 && wrong.size < 3; t += 1) {
    const perm = shuffle(rng, words);
    if (perm[perm.length - 1] !== last) wrong.add(`${perm.join(' ')}।`);
  }
  const question = 'शब्दों को सही क्रम में लगाओ। सही वाक्य कौन-सा है?';
  return hi({
    question,
    visual: shuffle(rng, words).join('  /  '),
    answer: correct,
    options: shuffle(rng, [correct, ...wrong]),
    key: `${question}||${correct}`,
  });
};

// ═════════════════════════════════════════════════════════════════════════
// KANNADA
// ═════════════════════════════════════════════════════════════════════════

export const KANNADA_NUMBER_NAMES: Readonly<Record<number, string>> = {
  0: 'ಸೊನ್ನೆ',
  1: 'ಒಂದು',
  2: 'ಎರಡು',
  3: 'ಮೂರು',
  4: 'ನಾಲ್ಕು',
  5: 'ಐದು',
  6: 'ಆರು',
  7: 'ಏಳು',
  8: 'ಎಂಟು',
  9: 'ಒಂಬತ್ತು',
  10: 'ಹತ್ತು',
  11: 'ಹನ್ನೊಂದು',
  12: 'ಹನ್ನೆರಡು',
  13: 'ಹದಿಮೂರು',
  14: 'ಹದಿನಾಲ್ಕು',
  15: 'ಹದಿನೈದು',
  16: 'ಹದಿನಾರು',
  17: 'ಹದಿನೇಳು',
  18: 'ಹದಿನೆಂಟು',
  19: 'ಹತ್ತೊಂಬತ್ತು',
  20: 'ಇಪ್ಪತ್ತು',
  30: 'ಮೂವತ್ತು',
  40: 'ನಲವತ್ತು',
  50: 'ಐವತ್ತು',
  60: 'ಅರವತ್ತು',
  70: 'ಎಪ್ಪತ್ತು',
  80: 'ಎಂಬತ್ತು',
  90: 'ತೊಂಬತ್ತು',
  100: 'ನೂರು',
};
const KANNADA_NUMBERS = Object.keys(KANNADA_NUMBER_NAMES).map(Number);

const kanNumbers: Gen = (rng) => {
  const mode = randomInt(rng, 0, 3);
  if (mode >= 2) {
    const n = randomInt(rng, 1, 100);
    const near = neighbours(n, 1, 100);
    return mode === 2
      ? mcq(
          rng,
          `Which is ${n} in Kannada numerals?`,
          String(n),
          toKannadaDigits(n),
          near.map(toKannadaDigits),
        )
      : mcq(rng, `Which number is ${toKannadaDigits(n)}?`, '🔢', String(n), near.map(String));
  }
  const n = pickRandom(rng, KANNADA_NUMBERS);
  const name = KANNADA_NUMBER_NAMES[n]!;
  if (mode === 0) {
    return mcq(rng, `What is "${name}"?`, '🔢', String(n), KANNADA_NUMBERS.map(String));
  }
  return mcq(
    rng,
    `How do you say ${n} in Kannada?`,
    String(n),
    name,
    KANNADA_NUMBERS.map((x) => KANNADA_NUMBER_NAMES[x]!),
  );
};

export const KANNADA_ANIMALS: readonly (readonly [string, string, string])[] = [
  ['🐘', 'ಆನೆ', 'Elephant'],
  ['🐯', 'ಹುಲಿ', 'Tiger'],
  ['🐶', 'ನಾಯಿ', 'Dog'],
  ['🐱', 'ಬೆಕ್ಕು', 'Cat'],
  ['🐄', 'ಹಸು', 'Cow'],
  ['🦁', 'ಸಿಂಹ', 'Lion'],
  ['🐵', 'ಕೋತಿ', 'Monkey'],
  ['🐰', 'ಮೊಲ', 'Rabbit'],
  ['🐴', 'ಕುದುರೆ', 'Horse'],
  ['🐟', 'ಮೀನು', 'Fish'],
  ['🐦', 'ಹಕ್ಕಿ', 'Bird'],
  ['🐻', 'ಕರಡಿ', 'Bear'],
  ['🦌', 'ಜಿಂಕೆ', 'Deer'],
  ['🐐', 'ಆಡು', 'Goat'],
  ['🦊', 'ನರಿ', 'Fox'],
  ['🐺', 'ತೋಳ', 'Wolf'],
  ['🐸', 'ಕಪ್ಪೆ', 'Frog'],
  ['🐢', 'ಆಮೆ', 'Tortoise'],
  ['🦎', 'ಹಲ್ಲಿ', 'Lizard'],
  ['🐍', 'ಹಾವು', 'Snake'],
  ['🦋', 'ಚಿಟ್ಟೆ', 'Butterfly'],
  ['🐓', 'ಕೋಳಿ', 'Hen'],
  ['🐪', 'ಒಂಟೆ', 'Camel'],
  ['🦒', 'ಜಿರಾಫೆ', 'Giraffe'],
  ['🦓', 'ಜೀಬ್ರಾ', 'Zebra'],
  ['🦉', 'ಗೂಬೆ', 'Owl'],
  ['🦜', 'ಗಿಣಿ', 'Parrot'],
  ['🦚', 'ನವಿಲು', 'Peacock'],
  ['🦅', 'ಹದ್ದು', 'Eagle'],
  ['🦢', 'ಹಂಸ', 'Swan'],
  ['🐆', 'ಚಿರತೆ', 'Leopard'],
];

const kanAnimals: Gen = (rng) => {
  const { row, answer, distractors } =
    rng() < 0.5
      ? factPair(
          rng,
          KANNADA_ANIMALS,
          (r) => r[1],
          (r) => r[2],
        )
      : factPair(
          rng,
          KANNADA_ANIMALS,
          (r) => r[2],
          (r) => r[1],
        );
  const question =
    answer === row[2] ? `"${row[1]}" ಎಂದರೆ ಯಾವ ಪ್ರಾಣಿ?` : `Which Kannada word means "${row[2]}"?`;
  return {
    question,
    visual: row[0],
    answer,
    options: finalize(rng, answer, distractors),
    key: `${question}||${answer}`,
  };
};

export const LANGUAGE_GENERATORS: Readonly<Record<string, Gen>> = {
  engAlphabet,
  engRhyme,
  engOpposites,
  engPlurals,
  engArticles,
  engIsAmAre,
  engThisThese,
  engPronouns,
  engNamingWords,
  engActionWords,
  engDescribingWords,
  engColours,
  engSentenceOrder,
  engPunctuation,
  engSpelling,
  hinNumbers,
  hinDays,
  hinOpposites,
  hinGender,
  hinPlural,
  hinAnimals,
  hinFruitsVeg,
  hinActionWords,
  hinVisheshan,
  hinSarvanam,
  hinSentenceOrder,
  kanNumbers,
  kanAnimals,
};
