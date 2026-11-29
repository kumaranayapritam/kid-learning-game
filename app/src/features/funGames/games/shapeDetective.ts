import { pickRandom, shuffle } from '../../../services/rng';
import type { FunGameDef } from '../types';
import { createQuizRoundsGame } from './quizRounds';

const OBJECTS = [
  { name: 'pizza slice', emoji: '🍕', shape: 'Triangle' },
  { name: 'full moon', emoji: '🌕', shape: 'Circle' },
  { name: 'book', emoji: '📖', shape: 'Rectangle' },
  { name: 'dice', emoji: '🎲', shape: 'Square' },
  { name: 'football', emoji: '⚽', shape: 'Circle' },
  { name: 'door', emoji: '🚪', shape: 'Rectangle' },
  { name: 'egg', emoji: '🥚', shape: 'Oval' },
  { name: 'doughnut', emoji: '🍩', shape: 'Circle' },
  { name: 'television', emoji: '📺', shape: 'Rectangle' },
  { name: 'tent', emoji: '⛺', shape: 'Triangle' },
  { name: 'clock', emoji: '🕐', shape: 'Circle' },
  { name: 'envelope', emoji: '✉️', shape: 'Rectangle' },
  { name: 'watermelon', emoji: '🍉', shape: 'Oval' },
  { name: 'traffic sign', emoji: '⚠️', shape: 'Triangle' },
  { name: 'ice cream cone', emoji: '🍦', shape: 'Cone' },
  { name: 'soda can', emoji: '🥫', shape: 'Cylinder' },
  { name: 'ice cube', emoji: '🧊', shape: 'Cube' },
  { name: 'globe', emoji: '🌍', shape: 'Sphere' },
  { name: 'box', emoji: '📦', shape: 'Cuboid' },
];

// Wrong options are drawn only from the target's own family. Mixing them
// made answers ambiguous (a football is a Circle in 2D but also a Sphere;
// a dice is a Square face but also a Cube).
const SHAPES_2D = ['Circle', 'Square', 'Triangle', 'Rectangle', 'Oval'];
const SHAPES_3D = ['Cube', 'Cuboid', 'Cone', 'Cylinder', 'Sphere'];

/** Maths shapes game: spot the shape of everyday objects. */
export function createShapeDetectiveGame(def: {
  id: string;
  title: string;
  description: string;
}): FunGameDef {
  return createQuizRoundsGame(def, {
    rounds: 10,
    makeRound(rng) {
      const target = pickRandom(rng, OBJECTS);
      const family = SHAPES_3D.includes(target.shape) ? SHAPES_3D : SHAPES_2D;
      const wrong = shuffle(
        rng,
        family.filter((s) => s !== target.shape),
      ).slice(0, 3);

      const choices = shuffle(rng, [
        { label: target.shape, correct: true },
        ...wrong.map((label) => ({ label, correct: false })),
      ]);

      return {
        prompt: `What shape is the ${target.name}?`,
        visual: target.emoji,
        choices,
        speak: { text: `What shape is the ${target.name}?`, lang: 'en-US' },
        answerLabel: target.shape,
      };
    },
  });
}
