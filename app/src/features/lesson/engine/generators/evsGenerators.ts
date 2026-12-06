import type { Rng } from '../../../../services/rng';
import { pickRandom, randomInt } from '../../../../services/rng';
import { factPair, finalize, oddOneOut, oneOf, type Gen, type GeneratedItem } from './genKit';

/**
 * Procedural generators for EVS / Science, GK and Computer (CBSE Class 1).
 * Each draws from a hand-checked fact table; the generator only picks a
 * fact, a direction (forward/reverse) and believable wrong choices.
 */

/** Forward/reverse question about one fact column pair. */
function ask<T>(
  rng: Rng,
  rows: readonly T[],
  from: (r: T) => string | undefined,
  to: (r: T) => string | undefined,
  question: (given: string, row: T) => string,
  visual: (row: T) => string,
): GeneratedItem {
  const { row, given, answer, distractors } = factPair(rng, rows, from, to);
  const q = question(given, row);
  return {
    question: q,
    visual: visual(row),
    answer,
    options: finalize(rng, answer, distractors),
    key: `${q}||${answer}`,
  };
}

// ── Animals ──────────────────────────────────────────────────────────────

interface Animal {
  n: string;
  e: string;
  home?: string;
  baby?: string;
  sound?: string;
  legs?: number;
  moves?: 'Walks' | 'Flies' | 'Swims' | 'Hops' | 'Crawls';
  cover?: 'Fur' | 'Feathers' | 'Scales' | 'Shell' | 'Wool';
  kind?: 'wild' | 'domestic';
}

const ANIMALS: readonly Animal[] = [
  {
    n: 'Dog',
    e: '🐶',
    home: 'Kennel',
    baby: 'Puppy',
    sound: 'Barks',
    legs: 4,
    moves: 'Walks',
    cover: 'Fur',
    kind: 'domestic',
  },
  {
    n: 'Cat',
    e: '🐱',
    baby: 'Kitten',
    sound: 'Meows',
    legs: 4,
    moves: 'Walks',
    cover: 'Fur',
    kind: 'domestic',
  },
  {
    n: 'Cow',
    e: '🐄',
    home: 'Shed',
    baby: 'Calf',
    sound: 'Moos',
    legs: 4,
    moves: 'Walks',
    kind: 'domestic',
  },
  {
    n: 'Horse',
    e: '🐴',
    home: 'Stable',
    baby: 'Foal',
    sound: 'Neighs',
    legs: 4,
    moves: 'Walks',
    kind: 'domestic',
  },
  {
    n: 'Sheep',
    e: '🐑',
    baby: 'Lamb',
    sound: 'Bleats',
    legs: 4,
    moves: 'Walks',
    cover: 'Wool',
    kind: 'domestic',
  },
  { n: 'Goat', e: '🐐', baby: 'Kid', legs: 4, moves: 'Walks', kind: 'domestic' },
  {
    n: 'Pig',
    e: '🐷',
    home: 'Sty',
    baby: 'Piglet',
    sound: 'Grunts',
    legs: 4,
    moves: 'Walks',
    kind: 'domestic',
  },
  {
    n: 'Hen',
    e: '🐔',
    home: 'Coop',
    baby: 'Chick',
    sound: 'Clucks',
    legs: 2,
    cover: 'Feathers',
    kind: 'domestic',
  },
  { n: 'Duck', e: '🦆', baby: 'Duckling', sound: 'Quacks', legs: 2, cover: 'Feathers' },
  {
    n: 'Lion',
    e: '🦁',
    home: 'Den',
    baby: 'Cub',
    sound: 'Roars',
    legs: 4,
    moves: 'Walks',
    cover: 'Fur',
    kind: 'wild',
  },
  {
    n: 'Tiger',
    e: '🐯',
    home: 'Den',
    baby: 'Cub',
    legs: 4,
    moves: 'Walks',
    cover: 'Fur',
    kind: 'wild',
  },
  {
    n: 'Bear',
    e: '🐻',
    home: 'Cave',
    baby: 'Cub',
    legs: 4,
    moves: 'Walks',
    cover: 'Fur',
    kind: 'wild',
  },
  {
    n: 'Elephant',
    e: '🐘',
    baby: 'Calf',
    sound: 'Trumpets',
    legs: 4,
    moves: 'Walks',
    kind: 'wild',
  },
  { n: 'Monkey', e: '🐒', home: 'Tree', legs: 4, kind: 'wild' },
  { n: 'Deer', e: '🦌', baby: 'Fawn', legs: 4, moves: 'Walks', kind: 'wild' },
  { n: 'Kangaroo', e: '🦘', baby: 'Joey', moves: 'Hops', kind: 'wild' },
  { n: 'Frog', e: '🐸', home: 'Pond', baby: 'Tadpole', sound: 'Croaks', legs: 4, moves: 'Hops' },
  {
    n: 'Rabbit',
    e: '🐰',
    home: 'Burrow',
    baby: 'Bunny',
    legs: 4,
    moves: 'Hops',
    cover: 'Fur',
    kind: 'domestic',
  },
  { n: 'Bee', e: '🐝', home: 'Hive', sound: 'Buzzes', legs: 6, moves: 'Flies' },
  { n: 'Spider', e: '🕷️', home: 'Web', legs: 8, moves: 'Crawls' },
  { n: 'Ant', e: '🐜', home: 'Anthill', legs: 6, moves: 'Crawls' },
  {
    n: 'Bird',
    e: '🐦',
    home: 'Nest',
    baby: 'Chick',
    sound: 'Chirps',
    legs: 2,
    moves: 'Flies',
    cover: 'Feathers',
  },
  { n: 'Owl', e: '🦉', baby: 'Owlet', sound: 'Hoots', legs: 2, moves: 'Flies', cover: 'Feathers' },
  { n: 'Parrot', e: '🦜', legs: 2, moves: 'Flies', cover: 'Feathers' },
  { n: 'Fish', e: '🐟', home: 'Water', legs: 0, moves: 'Swims', cover: 'Scales' },
  { n: 'Snake', e: '🐍', home: 'Hole', sound: 'Hisses', legs: 0, moves: 'Crawls', cover: 'Scales' },
  { n: 'Tortoise', e: '🐢', legs: 4, moves: 'Crawls', cover: 'Shell' },
  { n: 'Mouse', e: '🐭', home: 'Hole', sound: 'Squeaks', legs: 4 },
  { n: 'Butterfly', e: '🦋', baby: 'Caterpillar', legs: 6, moves: 'Flies' },
];

const a = (x: Animal) => `${x.e} ${x.n}`;
/** "a dog" / "an owl" */
const withA = (w: string) => `${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}`;

const evsAnimalHomes: Gen = (rng) =>
  rng() < 0.6
    ? ask(
        rng,
        ANIMALS,
        (x) => x.n,
        (x) => x.home,
        (g) => `Where does ${withA(g.toLowerCase())} live?`,
        (x) => x.e,
      )
    : ask(
        rng,
        ANIMALS,
        (x) => x.home,
        (x) => x.n,
        (g) => `Which animal lives here: ${g}?`,
        () => '🏡',
      );

const evsAnimalBabiesSounds: Gen = (rng) => {
  const mode = randomInt(rng, 0, 3);
  if (mode === 0) {
    return ask(
      rng,
      ANIMALS,
      (x) => x.n,
      (x) => x.baby,
      (g) => `What is the baby of ${withA(g.toLowerCase())} called?`,
      (x) => x.e,
    );
  }
  if (mode === 1) {
    return ask(
      rng,
      ANIMALS,
      (x) => x.baby,
      (x) => x.n,
      (g) => `Whose baby is called ${withA(g.toLowerCase())}?`,
      () => '🍼',
    );
  }
  if (mode === 2) {
    return ask(
      rng,
      ANIMALS,
      (x) => x.n,
      (x) => x.sound,
      (g) => `What sound does ${withA(g.toLowerCase())} make? It…`,
      (x) => x.e,
    );
  }
  return ask(
    rng,
    ANIMALS,
    (x) => x.sound,
    (x) => x.n,
    (g) => `Which animal ${g.toLowerCase()}?`,
    () => '🔊',
  );
};

const WATER_ANIMALS = ['🐟 Fish', '🐳 Whale', '🐙 Octopus', '🦀 Crab', '🐬 Dolphin', '🦈 Shark'];
const LAND_ANIMALS = [
  '🐄 Cow',
  '🦁 Lion',
  '🐶 Dog',
  '🐰 Rabbit',
  '🐴 Horse',
  '🐘 Elephant',
  '🐱 Cat',
];
const BIRDS = ['🐔 Hen', '🦆 Duck', '🦜 Parrot', '🦚 Peacock', '🦉 Owl', '🦅 Eagle', '🕊️ Pigeon'];
const INSECTS = ['🐝 Bee', '🐜 Ant', '🦋 Butterfly', '🦟 Mosquito', '🐞 Ladybird'];
const NOT_INSECTS_OR_BIRDS = ['🐶 Dog', '🐟 Fish', '🐸 Frog', '🐄 Cow', '🐱 Cat', '🐘 Elephant'];

const evsAnimalFacts: Gen = (rng) => {
  const mode = randomInt(rng, 0, 7);
  if (mode === 0) {
    return ask(
      rng,
      ANIMALS,
      (x) => x.n,
      (x) => (x.legs === undefined ? undefined : String(x.legs)),
      (g) => `How many legs does ${withA(g.toLowerCase())} have?`,
      (x) => x.e,
    );
  }
  if (mode === 1) {
    return ask(
      rng,
      ANIMALS,
      (x) => x.n,
      (x) => x.moves,
      (g) => `How does ${withA(g.toLowerCase())} move?`,
      (x) => x.e,
    );
  }
  if (mode === 2) {
    return ask(
      rng,
      ANIMALS,
      (x) => x.n,
      (x) => x.cover,
      (g) => `What covers the body of ${withA(g.toLowerCase())}?`,
      (x) => x.e,
    );
  }
  const wild = ANIMALS.filter((x) => x.kind === 'wild').map(a);
  const tame = ANIMALS.filter((x) => x.kind === 'domestic').map(a);
  if (mode === 3) return oneOf(rng, 'Which one is a WILD animal?', '🌳', wild, tame);
  if (mode === 4)
    return oneOf(rng, 'Which one is a DOMESTIC (pet or farm) animal?', '🏡', tame, wild);
  if (mode === 5) return oneOf(rng, 'Which one lives in WATER?', '🌊', WATER_ANIMALS, LAND_ANIMALS);
  if (mode === 6)
    return oneOf(rng, 'Which one is a BIRD?', '🪶', BIRDS, [
      ...NOT_INSECTS_OR_BIRDS,
      '🦋 Butterfly',
    ]);
  return oneOf(rng, 'Which one is an INSECT?', '🔍', INSECTS, [
    ...NOT_INSECTS_OR_BIRDS,
    '🕷️ Spider',
  ]);
};

// ── Body & senses ────────────────────────────────────────────────────────

const BODY: readonly { part: string; e: string; job: string }[] = [
  { part: 'Eyes', e: '👀', job: 'See' },
  { part: 'Ears', e: '👂', job: 'Hear' },
  { part: 'Nose', e: '👃', job: 'Smell' },
  { part: 'Tongue', e: '👅', job: 'Taste' },
  { part: 'Skin', e: '✋', job: 'Feel touch' },
  { part: 'Legs', e: '🦵', job: 'Walk' },
  { part: 'Teeth', e: '🦷', job: 'Chew food' },
  { part: 'Hands', e: '🤲', job: 'Hold things' },
  { part: 'Brain', e: '🧠', job: 'Think' },
  { part: 'Heart', e: '❤️', job: 'Pump blood' },
];
const SENSE_ORGANS = ['👀 Eyes', '👂 Ears', '👃 Nose', '👅 Tongue', '✋ Skin'];
const NOT_SENSE_ORGANS = ['🦵 Legs', '🦷 Teeth', '💪 Arms', '🦶 Feet', '💇 Hair'];
const SENSE_CLUES: readonly [string, string, string][] = [
  ['the bell is ringing', '🔔', 'Ears'],
  ['the music is playing', '🎵', 'Ears'],
  ['the dog is barking', '🐕', 'Ears'],
  ['the rose smells nice', '🌹', 'Nose'],
  ['something is burning', '💨', 'Nose'],
  ['the lemon is sour', '🍋', 'Tongue'],
  ['the ice cream is sweet', '🍦', 'Tongue'],
  ['the rainbow has seven colours', '🌈', 'Eyes'],
  ['the traffic light is red', '🚦', 'Eyes'],
  ['the teddy bear is soft', '🧸', 'Skin'],
  ['the ice is cold', '🧊', 'Skin'],
  ['the tea is hot', '☕', 'Skin'],
];

const evsBody: Gen = (rng) => {
  const mode = randomInt(rng, 0, 3);
  if (mode === 0) {
    return ask(
      rng,
      BODY,
      (x) => x.job,
      (x) => x.part,
      (g) => `Which body part helps us ${g.toLowerCase()}?`,
      () => '🧍',
    );
  }
  if (mode === 1) {
    return ask(
      rng,
      BODY,
      (x) => x.part,
      (x) => x.job,
      (g) => `What do our ${g.toLowerCase()} help us do?`,
      (x) => x.e,
    );
  }
  if (mode === 2)
    return oneOf(rng, 'Which one is a SENSE organ?', '🖐️', SENSE_ORGANS, NOT_SENSE_ORGANS);
  return ask(
    rng,
    SENSE_CLUES,
    (x) => x[0],
    (x) => x[2],
    (g) => `Which body part tells us that ${g}?`,
    (x) => x[1],
  );
};

// ── Plants ───────────────────────────────────────────────────────────────

const PLANT_PARTS: readonly [string, string][] = [
  ['makes food for the plant', 'Leaves'],
  ['holds the plant in the soil', 'Roots'],
  ['holds the plant up straight', 'Stem'],
  ['grows into a new plant', 'Seed'],
  ['turns into a fruit', 'Flower'],
];
const WE_EAT: readonly [string, string, string][] = [
  ['carrot', '🥕', 'Root'],
  ['radish', '🌱', 'Root'],
  ['spinach', '🥬', 'Leaves'],
  ['cabbage', '🥬', 'Leaves'],
  ['cauliflower', '🥦', 'Flower'],
  ['apple', '🍎', 'Fruit'],
  ['mango', '🥭', 'Fruit'],
  ['peas', '🌱', 'Seeds'],
  ['beans', '🌱', 'Seeds'],
  ['sugarcane', '🎋', 'Stem'],
];
const FROM_PLANTS = ['🧵 Cotton', '🪵 Wood', '📄 Paper', '🍚 Rice', '🌾 Wheat', '🍎 Apple'];
const FROM_ANIMALS = ['🥛 Milk', '🥚 Egg', '🍯 Honey', '🧶 Wool', '🧣 Silk'];

const evsPlants: Gen = (rng) => {
  const mode = randomInt(rng, 0, 3);
  if (mode === 0) {
    return ask(
      rng,
      PLANT_PARTS,
      (x) => x[0],
      (x) => x[1],
      (g) => `Which part of a plant ${g}?`,
      () => '🌱',
    );
  }
  if (mode === 1) {
    return ask(
      rng,
      WE_EAT,
      (x) => x[0],
      (x) => x[2],
      (g) => `When we eat ${g}, which part of the plant are we eating?`,
      (x) => x[1],
    );
  }
  if (mode === 2)
    return oneOf(rng, 'Which one do we get from PLANTS?', '🌳', FROM_PLANTS, FROM_ANIMALS);
  return oneOf(rng, 'Which one do we get from ANIMALS?', '🐄', FROM_ANIMALS, FROM_PLANTS);
};

// ── Food ─────────────────────────────────────────────────────────────────

const ANIMAL_GIVES: readonly [string, string, string][] = [
  ['cow', '🐄', 'Milk'],
  ['hen', '🐔', 'Eggs'],
  ['honeybee', '🐝', 'Honey'],
  ['sheep', '🐑', 'Wool'],
  ['silkworm', '🐛', 'Silk'],
];
const FRUITS = [
  '🍎 Apple',
  '🍌 Banana',
  '🥭 Mango',
  '🍇 Grapes',
  '🍊 Orange',
  '🍉 Watermelon',
  '🍍 Pineapple',
  '🍐 Pear',
];
const VEGETABLES = [
  '🥕 Carrot',
  '🥔 Potato',
  '🧅 Onion',
  '🍆 Brinjal',
  '🥬 Cabbage',
  '🫑 Capsicum',
];
const HEALTHY = [
  '🍎 Apple',
  '🥕 Carrot',
  '🥛 Milk',
  '🥗 Salad',
  '🍌 Banana',
  '🥚 Egg',
  '🍚 Rice and dal',
];
const JUNK = ['🍟 Fries', '🍬 Candy', '🥤 Cola', '🍩 Doughnut', '🍭 Lollipop', '🍔 Burger'];

const evsFood: Gen = (rng) => {
  const mode = randomInt(rng, 0, 4);
  if (mode === 0) {
    return ask(
      rng,
      ANIMAL_GIVES,
      (x) => x[0],
      (x) => x[2],
      (g) => `What do we get from a ${g}?`,
      (x) => x[1],
    );
  }
  if (mode === 1) return oneOf(rng, 'Which one is a FRUIT?', '🧺', FRUITS, VEGETABLES);
  if (mode === 2) return oneOf(rng, 'Which one is a VEGETABLE?', '🧺', VEGETABLES, FRUITS);
  if (mode === 3) return oneOf(rng, 'Which food is HEALTHY?', '💪', HEALTHY, JUNK);
  return oddOneOut(rng, 'Which one is NOT a fruit?', '🤔', FRUITS, VEGETABLES);
};

// ── Seasons & clothes ────────────────────────────────────────────────────

const SEASON_THINGS: Record<'Summer' | 'Winter' | 'Rainy', string[]> = {
  Summer: ['🍦 Ice cream', '🕶️ Sunglasses', '🧢 Cap', '🍉 Watermelon', '👕 Cotton clothes'],
  Winter: ['🧣 Scarf', '🧤 Gloves', '🧥 Sweater', '🧶 Woollen cap', '🔥 Bonfire'],
  Rainy: ['☔ Umbrella', '🌧️ Raincoat', '🥾 Gumboots', '🐸 Croaking frogs', '🌈 Rainbow'],
};
const SEASONS = Object.keys(SEASON_THINGS) as (keyof typeof SEASON_THINGS)[];

const evsSeasons: Gen = (rng) => {
  const season = pickRandom(rng, SEASONS);
  const mine = SEASON_THINGS[season];
  const others = SEASONS.filter((s) => s !== season).flatMap((s) => SEASON_THINGS[s]);
  if (rng() < 0.5) {
    return oneOf(
      rng,
      `Which one goes with the ${season.toUpperCase()} season?`,
      season === 'Summer' ? '☀️' : season === 'Winter' ? '❄️' : '🌧️',
      mine,
      others,
    );
  }
  const thing = pickRandom(rng, mine);
  const question = `In which season do we see or use: ${thing}?`;
  return {
    question,
    visual: thing.split(' ')[0]!,
    answer: season,
    options: finalize(rng, season, SEASONS),
    key: question,
  };
};

// ── Living / non-living ──────────────────────────────────────────────────

const LIVING = [
  '🐶 Dog',
  '🌳 Tree',
  '🐦 Bird',
  '👧 Girl',
  '🌻 Sunflower',
  '🐟 Fish',
  '🐜 Ant',
  '🐄 Cow',
  '🌱 Plant',
  '🦋 Butterfly',
];
const NON_LIVING = [
  '⚽ Ball',
  '🪑 Chair',
  '📘 Book',
  '🚗 Car',
  '✏️ Pencil',
  '⏰ Clock',
  '🧸 Teddy bear',
  '👟 Shoe',
  '📱 Phone',
  '🥄 Spoon',
];

const evsLiving: Gen = (rng) => {
  const mode = randomInt(rng, 0, 2);
  if (mode === 0) return oneOf(rng, 'Which one is LIVING?', '💚', LIVING, NON_LIVING);
  if (mode === 1) return oneOf(rng, 'Which one is NON-LIVING?', '🧱', NON_LIVING, LIVING);
  const alive = rng() < 0.5;
  const thing = pickRandom(rng, alive ? LIVING : NON_LIVING);
  const question = `Is this living or non-living? ${thing}`;
  const answer = alive ? 'Living' : 'Non-living';
  return {
    question,
    visual: thing.split(' ')[0]!,
    answer,
    options: finalize(rng, answer, ['Living', 'Non-living']),
    key: question,
  };
};

// ── Good habits & safety ─────────────────────────────────────────────────

const GOOD_HABITS = [
  'Brush teeth twice a day',
  'Wash hands before eating',
  'Take a bath every day',
  'Cut nails regularly',
  'Cover your mouth when you sneeze',
  'Eat fruits and vegetables',
  'Sleep early and wake up early',
  'Drink clean water',
  'Throw waste in the dustbin',
  'Cross the road at the zebra crossing',
  'Wear a helmet on a bike',
  'Say please and thank you',
  'Keep your room tidy',
  'Play outdoors every day',
  'Hold an elder’s hand while crossing the road',
];
const BAD_HABITS = [
  'Bite your nails',
  'Eat with dirty hands',
  'Throw litter on the road',
  'Play with fire',
  'Touch switches with wet hands',
  'Go with a stranger',
  'Eat junk food every day',
  'Watch TV for many hours',
  'Run on the road',
  'Leave the tap running',
  'Push friends on the stairs',
  'Lean out of a moving bus',
  'Put coins in your mouth',
];

const evsHabits: Gen = (rng) =>
  rng() < 0.6
    ? oneOf(rng, 'Which one is a GOOD habit?', '👍', GOOD_HABITS, BAD_HABITS)
    : oneOf(rng, 'Which one is a BAD or unsafe habit?', '⚠️', BAD_HABITS, GOOD_HABITS);

// ── Helpers in our neighbourhood ─────────────────────────────────────────

interface Helper {
  who: string;
  e: string;
  work: string;
  place?: string;
  tool?: string;
}
const HELPERS: readonly Helper[] = [
  { who: 'Doctor', e: '🧑‍⚕️', work: 'treats sick people', place: 'Hospital', tool: 'Stethoscope' },
  { who: 'Teacher', e: '🧑‍🏫', work: 'teaches children', place: 'School', tool: 'Chalk and board' },
  { who: 'Farmer', e: '🧑‍🌾', work: 'grows crops', place: 'Field', tool: 'Plough' },
  {
    who: 'Postman',
    e: '📮',
    work: 'delivers letters',
    place: 'Post office',
    tool: 'Bag of letters',
  },
  { who: 'Cobbler', e: '👞', work: 'mends shoes' },
  { who: 'Tailor', e: '🧵', work: 'stitches clothes', tool: 'Needle and thread' },
  { who: 'Carpenter', e: '🪚', work: 'makes furniture from wood', tool: 'Saw' },
  { who: 'Barber', e: '💈', work: 'cuts hair', place: 'Salon', tool: 'Scissors' },
  { who: 'Cook', e: '🧑‍🍳', work: 'cooks food', place: 'Kitchen' },
  {
    who: 'Firefighter',
    e: '🧑‍🚒',
    work: 'puts out fires',
    place: 'Fire station',
    tool: 'Water hose',
  },
  { who: 'Police officer', e: '👮', work: 'keeps us safe from thieves', place: 'Police station' },
  { who: 'Pilot', e: '🧑‍✈️', work: 'flies an aeroplane', place: 'Airport' },
  { who: 'Dentist', e: '🦷', work: 'looks after our teeth' },
  { who: 'Baker', e: '🍞', work: 'bakes bread and cakes', place: 'Bakery', tool: 'Oven' },
  { who: 'Potter', e: '🏺', work: 'makes pots from clay', tool: 'Potter’s wheel' },
  { who: 'Gardener', e: '🌻', work: 'looks after plants', place: 'Garden' },
  { who: 'Plumber', e: '🔧', work: 'fixes water pipes', tool: 'Wrench' },
  { who: 'Electrician', e: '💡', work: 'fixes wires and lights' },
  { who: 'Bus driver', e: '🚌', work: 'drives a bus' },
];

const evsHelpers: Gen = (rng) => {
  const mode = randomInt(rng, 0, 3);
  if (mode === 0) {
    return ask(
      rng,
      HELPERS,
      (x) => x.work,
      (x) => x.who,
      (g) => `Who ${g}?`,
      () => '🏘️',
    );
  }
  if (mode === 1) {
    return ask(
      rng,
      HELPERS,
      (x) => x.who,
      (x) => x.place,
      (g) => `Where does a ${g.toLowerCase()} work?`,
      (x) => x.e,
    );
  }
  if (mode === 2) {
    return ask(
      rng,
      HELPERS,
      (x) => x.who,
      (x) => x.tool,
      (g) => `What does a ${g.toLowerCase()} use?`,
      (x) => x.e,
    );
  }
  return ask(
    rng,
    HELPERS,
    (x) => x.tool,
    (x) => x.who,
    (g) => `Who uses this: ${g}?`,
    () => '🧰',
  );
};

// ── Houses ───────────────────────────────────────────────────────────────

const HOUSES: readonly [string, string, string][] = [
  ['is made of ice blocks', '🧊', 'Igloo'],
  ['floats on water', '🛶', 'Houseboat'],
  ['is made of mud and straw', '🛖', 'Hut'],
  ['is made of cloth and can be carried', '⛺', 'Tent'],
  ['is built up in a tree', '🌳', 'Tree house'],
  ['has many homes, one above another', '🏢', 'Flat'],
];

const evsHouses: Gen = (rng) =>
  rng() < 0.5
    ? ask(
        rng,
        HOUSES,
        (x) => x[0],
        (x) => x[2],
        (g) => `Which house ${g}?`,
        (x) => x[1],
      )
    : evsAnimalHomes(rng);

// ── Transport & communication ────────────────────────────────────────────

const TRANSPORT: readonly [string, 'Land' | 'Water' | 'Air'][] = [
  ['🚗 Car', 'Land'],
  ['🚌 Bus', 'Land'],
  ['🚲 Bicycle', 'Land'],
  ['🚂 Train', 'Land'],
  ['🛺 Auto-rickshaw', 'Land'],
  ['🚚 Truck', 'Land'],
  ['🛵 Scooter', 'Land'],
  ['🚢 Ship', 'Water'],
  ['⛵ Sailboat', 'Water'],
  ['⛴️ Ferry', 'Water'],
  ['🛶 Canoe', 'Water'],
  ['✈️ Aeroplane', 'Air'],
  ['🚁 Helicopter', 'Air'],
  ['🚀 Rocket', 'Air'],
];
const EMERGENCY: readonly [string, string, string][] = [
  ['takes sick people to hospital', '🚑', 'Ambulance'],
  ['comes to put out a fire', '🚒', 'Fire engine'],
  ['brings the police quickly', '🚓', 'Police car'],
  ['runs on rails', '🛤️', 'Train'],
];
const COMMUNICATION = [
  '📱 Mobile phone',
  '✉️ Letter',
  '📺 Television',
  '📻 Radio',
  '📰 Newspaper',
  '💻 Email',
];
const NOT_COMMUNICATION = [
  '🪑 Chair',
  '🍎 Apple',
  '⚽ Ball',
  '🥄 Spoon',
  '🧸 Teddy bear',
  '👟 Shoe',
];

const evsTransport: Gen = (rng) => {
  const mode = randomInt(rng, 0, 3);
  if (mode === 0) {
    const where = pickRandom(rng, ['Land', 'Water', 'Air'] as const);
    return oneOf(
      rng,
      `Which one moves ${where === 'Land' ? 'on LAND' : where === 'Water' ? 'on WATER' : 'in the AIR'}?`,
      where === 'Land' ? '🛣️' : where === 'Water' ? '🌊' : '☁️',
      TRANSPORT.filter((t) => t[1] === where).map((t) => t[0]),
      TRANSPORT.filter((t) => t[1] !== where).map((t) => t[0]),
    );
  }
  if (mode === 1) {
    return ask(
      rng,
      TRANSPORT,
      (x) => x[0],
      (x) => x[1],
      (g) => `Where does this vehicle move: ${g}?`,
      (x) => x[0].split(' ')[0]!,
    );
  }
  if (mode === 2) {
    return ask(
      rng,
      EMERGENCY,
      (x) => x[0],
      (x) => x[2],
      (g) => `Which vehicle ${g}?`,
      (x) => x[1],
    );
  }
  return oneOf(
    rng,
    'Which one is a means of COMMUNICATION?',
    '📡',
    COMMUNICATION,
    NOT_COMMUNICATION,
  );
};

// ── GK: festivals, sports ────────────────────────────────────────────────

const FESTIVALS: readonly [string, string, string][] = [
  ['is the festival of lights', '🪔', 'Diwali'],
  ['is the festival of colours', '🎨', 'Holi'],
  ['is when sisters tie a rakhi on brothers', '🧵', 'Raksha Bandhan'],
  ['has a decorated tree and Santa Claus', '🎄', 'Christmas'],
  ['starts when the new moon is seen, and we eat sweet sevaiyan', '🌙', 'Eid'],
  ['is when we fly kites in January', '🪁', 'Makar Sankranti'],
  ['celebrates Lord Ganesha', '🐘', 'Ganesh Chaturthi'],
  ['has boat races and flower rangoli (pookalam) in Kerala', '🛶', 'Onam'],
  ['is when a big Ravana is burnt', '🏹', 'Dussehra'],
  ['is the harvest festival of Tamil Nadu with sweet rice', '🍚', 'Pongal'],
  ['is the birthday of Lord Krishna, with dahi handi', '🪈', 'Janmashtami'],
  ['has nine nights of garba dancing', '💃', 'Navratri'],
  ['is the birthday of Guru Nanak', '🙏', 'Guru Nanak Jayanti'],
  ['is the spring harvest festival of Assam', '🌾', 'Bihu'],
];
const NATIONAL_DAYS: readonly [string, string][] = [
  ['Independence Day', '15 August'],
  ['Republic Day', '26 January'],
  ['Children’s Day', '14 November'],
  ['Teachers’ Day', '5 September'],
  ['Gandhi Jayanti', '2 October'],
];

const gkFestivals: Gen = (rng) => {
  const mode = randomInt(rng, 0, 2);
  if (mode === 0) {
    return ask(
      rng,
      FESTIVALS,
      (x) => x[0],
      (x) => x[2],
      (g) => `Which festival ${g}?`,
      (x) => x[1],
    );
  }
  if (mode === 1) {
    return ask(
      rng,
      NATIONAL_DAYS,
      (x) => x[0],
      (x) => x[1],
      (g) => `When do we celebrate ${g}?`,
      () => '🇮🇳',
    );
  }
  return ask(
    rng,
    NATIONAL_DAYS,
    (x) => x[1],
    (x) => x[0],
    (g) => `Which day do we celebrate on ${g}?`,
    () => '📅',
  );
};

const SPORTS: readonly { s: string; e: string; gear: string; team?: number; indoor: boolean }[] = [
  { s: 'Cricket', e: '🏏', gear: 'a bat, a ball and wickets', team: 11, indoor: false },
  { s: 'Football', e: '⚽', gear: 'a ball we kick into a goal', team: 11, indoor: false },
  { s: 'Hockey', e: '🏑', gear: 'a curved stick', team: 11, indoor: false },
  { s: 'Badminton', e: '🏸', gear: 'a shuttlecock', indoor: true },
  { s: 'Tennis', e: '🎾', gear: 'a racket and a fuzzy yellow ball', indoor: false },
  { s: 'Basketball', e: '🏀', gear: 'a ball thrown into a high ring', team: 5, indoor: false },
  {
    s: 'Volleyball',
    e: '🏐',
    gear: 'a ball hit over a high net with hands',
    team: 6,
    indoor: false,
  },
  { s: 'Chess', e: '♟️', gear: 'kings, queens and a black-and-white board', indoor: true },
  {
    s: 'Table tennis',
    e: '🏓',
    gear: 'small paddles and a tiny light ball on a table',
    indoor: true,
  },
  { s: 'Boxing', e: '🥊', gear: 'padded gloves', indoor: true },
  {
    s: 'Kabaddi',
    e: '🤼',
    gear: 'two teams on a court and a raider who holds their breath',
    team: 7,
    indoor: false,
  },
  { s: 'Carrom', e: '⚪', gear: 'a striker and coins on a square board', indoor: true },
];

const gkSports: Gen = (rng) => {
  const mode = randomInt(rng, 0, 3);
  if (mode === 0) {
    return ask(
      rng,
      SPORTS,
      (x) => x.gear,
      (x) => x.s,
      (g) => `Which game is played with ${g}?`,
      () => '🏅',
    );
  }
  if (mode === 1) {
    return ask(
      rng,
      SPORTS,
      (x) => x.s,
      (x) => (x.team ? String(x.team) : undefined),
      (g) => `How many players are in one ${g.toLowerCase()} team on the field?`,
      (x) => x.e,
    );
  }
  const indoor = SPORTS.filter((x) => x.indoor).map((x) => `${x.e} ${x.s}`);
  const outdoor = SPORTS.filter((x) => !x.indoor).map((x) => `${x.e} ${x.s}`);
  return mode === 2
    ? oneOf(rng, 'Which one is usually an INDOOR game?', '🏠', indoor, outdoor)
    : oneOf(rng, 'Which one is an OUTDOOR game?', '🏟️', outdoor, indoor);
};

// ── Computer ─────────────────────────────────────────────────────────────

const COMPUTER_PARTS: readonly [string, string, string][] = [
  ['Monitor', '🖥️', 'shows pictures and words'],
  ['Keyboard', '⌨️', 'types letters and numbers'],
  ['Mouse', '🖱️', 'points and clicks on the screen'],
  ['CPU', '🧠', 'works as the brain of the computer'],
  ['Speaker', '🔊', 'plays sound for everyone to hear'],
  ['Printer', '🖨️', 'prints our work on paper'],
  ['Microphone', '🎤', 'records our voice'],
  ['Webcam', '📷', 'shows our face in a video call'],
  ['Scanner', '📠', 'copies a paper page into the computer'],
  ['Pen drive', '💾', 'carries files from one computer to another'],
  ['Touchpad', '💻', 'works like a mouse on a laptop'],
];

const compParts: Gen = (rng) =>
  rng() < 0.5
    ? ask(
        rng,
        COMPUTER_PARTS,
        (x) => x[2],
        (x) => x[0],
        (g) => `Which part ${g}?`,
        () => '💻',
      )
    : ask(
        rng,
        COMPUTER_PARTS,
        (x) => x[0],
        (x) => x[2],
        (g) => `What does the ${g === 'CPU' ? 'CPU' : g.toLowerCase()} do? It…`,
        (x) => x[1],
      );

const MACHINES = [
  '💻 Computer',
  '📺 Television',
  '🌀 Fan',
  '📱 Mobile phone',
  '🧺 Washing machine',
  '📻 Radio',
  '📷 Camera',
  '❄️ Refrigerator',
];
const NOT_MACHINES = [
  '🪑 Chair',
  '📘 Book',
  '⚽ Ball',
  '🛏️ Bed',
  '🥄 Spoon',
  '🧸 Teddy bear',
  '🍎 Apple',
  '👕 Shirt',
];
const COMPUTER_CAN = [
  'Draw pictures',
  'Play music',
  'Do sums quickly',
  'Type letters',
  'Show videos',
  'Play games',
  'Store photos',
];
const COMPUTER_CANNOT = [
  'Eat food',
  'Sleep at night',
  'Grow taller',
  'Breathe air',
  'Walk to school',
  'Drink water',
  'Feel hungry',
];

const compMachines: Gen = (rng) => {
  const mode = randomInt(rng, 0, 3);
  if (mode === 0) return oneOf(rng, 'Which one is a MACHINE?', '⚙️', MACHINES, NOT_MACHINES);
  if (mode === 1) return oneOf(rng, 'Which one is NOT a machine?', '⚙️', NOT_MACHINES, MACHINES);
  if (mode === 2) return oneOf(rng, 'A computer CAN…', '💻', COMPUTER_CAN, COMPUTER_CANNOT);
  return oneOf(rng, 'A computer CANNOT…', '💻', COMPUTER_CANNOT, COMPUTER_CAN);
};

const COMPUTER_USES: readonly [string, string, string][] = [
  ['book train tickets', '🚉', 'Railway station'],
  ['keep records of patients', '🏥', 'Hospital'],
  ['keep track of our money', '🏦', 'Bank'],
  ['make report cards', '🏫', 'School'],
  ['print bills for what we buy', '🛒', 'Shop'],
  ['book aeroplane tickets', '✈️', 'Airport'],
  ['help find books to borrow', '📚', 'Library'],
];

const compUses: Gen = (rng) => {
  if (rng() < 0.6) {
    return ask(
      rng,
      COMPUTER_USES,
      (x) => x[0],
      (x) => x[2],
      (g) => `Where do people use computers to ${g}?`,
      (x) => x[1],
    );
  }
  return oneOf(rng, 'We can use a computer to…', '💻', COMPUTER_CAN, COMPUTER_CANNOT);
};

const KEYS_AND_CLICKS: readonly [string, string, string][] = [
  ['Space bar', '␣', 'puts a gap between two words'],
  ['Enter key', '↩️', 'takes us to the next line'],
  ['Backspace key', '⌫', 'rubs out the letter on the left'],
  ['Caps Lock key', '🔠', 'makes letters CAPITAL'],
  ['Arrow key', '⬅️➡️', 'moves the cursor up, down, left or right'],
  ['Double click', '🖱️', 'opens a file or a game'],
  ['Right click', '🖱️', 'opens a small menu'],
  ['Drag and drop', '✋', 'moves a picture from one place to another'],
  ['Delete key', '⌦', 'rubs out the letter on the right'],
  ['Shift key', '⇧', 'gives one capital letter while we hold it down'],
  ['Left click', '🖱️', 'selects or chooses something'],
];

const compKeys: Gen = (rng) =>
  rng() < 0.6
    ? ask(
        rng,
        KEYS_AND_CLICKS,
        (x) => x[2],
        (x) => x[0],
        (g) => `Which key or click ${g}?`,
        () => '⌨️',
      )
    : ask(
        rng,
        KEYS_AND_CLICKS,
        (x) => x[0],
        (x) => x[2],
        (g) => `What does the ${g} do? It…`,
        (x) => x[1],
      );

const LAB_GOOD = [
  'Sit up straight in front of the computer',
  'Keep your hands clean and dry',
  'Shut down the computer properly',
  'Keep a safe distance from the screen',
  'Handle the mouse gently',
  'Wait for your turn',
  'Ask the teacher before using a pen drive',
];
const LAB_BAD = [
  'Eat or drink near the computer',
  'Touch loose wires',
  'Bang the keyboard keys',
  'Pull out the plug while it is on',
  'Run around in the computer lab',
  'Sit very close to the screen',
  'Poke the screen with a pencil',
];

const compLabRules: Gen = (rng) =>
  rng() < 0.6
    ? oneOf(rng, 'Which is a GOOD computer lab habit?', '✅', LAB_GOOD, LAB_BAD)
    : oneOf(rng, 'Which should we NEVER do in the computer lab?', '🚫', LAB_BAD, LAB_GOOD);

export const EVS_GENERATORS: Readonly<Record<string, Gen>> = {
  evsAnimalHomes,
  evsAnimalBabiesSounds,
  evsAnimalFacts,
  evsBody,
  evsPlants,
  evsFood,
  evsSeasons,
  evsLiving,
  evsHabits,
  evsHelpers,
  evsHouses,
  evsTransport,
  gkFestivals,
  gkSports,
  compParts,
  compMachines,
  compUses,
  compKeys,
  compLabRules,
};
