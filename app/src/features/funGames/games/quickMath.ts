import { randomInt, shuffle } from '../../../services/rng';
import type { FunGameDef } from '../types';
import { createQuizRoundsGame } from './quizRounds';

/** CBSE Class 1 mental maths: progressive addition & subtraction up to 100. */
export function createQuickMathGame(def: {
  id: string;
  title: string;
  description: string;
}): FunGameDef {
  return createQuizRoundsGame(def, {
    rounds: 10,
    makeRound(rng, roundIndex) {
      const isAddition = rng() < 0.55;
      let a: number;
      let b: number;
      let answer: number;
      let symbol: string;
      const tier = roundIndex < 3 ? 20 : roundIndex < 6 ? 50 : 100;

      if (isAddition) {
        if (tier === 20) {
          a = randomInt(rng, 1, 15);
          b = randomInt(rng, 1, 20 - a);
        } else if (tier === 50) {
          a = randomInt(rng, 12, 42);
          b = rng() < 0.5 ? randomInt(rng, 1, 8) : randomInt(rng, 1, 3) * 10;
          if (a + b > 50) b = 50 - a;
        } else {
          a = randomInt(rng, 21, 79);
          b = rng() < 0.5 ? randomInt(rng, 1, 9) : randomInt(rng, 10, 100 - a);
          if (a + b > 100) b = 100 - a;
        }
        answer = a + b;
        symbol = '+';
      } else {
        if (tier === 20) {
          a = randomInt(rng, 2, 20);
          b = randomInt(rng, 1, a);
        } else if (tier === 50) {
          a = randomInt(rng, 21, 50);
          b = rng() < 0.5 ? randomInt(rng, 1, 9) : randomInt(rng, 1, 2) * 10;
        } else {
          a = randomInt(rng, 35, 100);
          b = rng() < 0.5 ? randomInt(rng, 1, 9) : randomInt(rng, 10, a - 1);
        }
        answer = a - b;
        symbol = '−';
      }

      const wrong = new Set<number>();
      let attempts = 0;
      while (wrong.size < 3 && attempts < 100) {
        const delta =
          tier > 20 && attempts % 3 === 0
            ? rng() < 0.5
              ? -10
              : 10
            : randomInt(rng, 1, 5) * (rng() < 0.5 ? -1 : 1);
        const candidate = answer + delta;
        if (candidate >= 0 && candidate <= 100 && candidate !== answer) wrong.add(candidate);
        attempts += 1;
      }

      const choices = shuffle(rng, [
        { label: String(answer), correct: true },
        ...[...wrong].map((n) => ({ label: String(n), correct: false })),
      ]);

      return {
        prompt: 'Tap the right answer!',
        visual: `${a} ${symbol} ${b} = ?`,
        choices,
        speak: {
          text: `${a} ${isAddition ? 'plus' : 'minus'} ${b} equals?`,
          lang: 'en-US',
        },
        answerLabel: String(answer),
      };
    },
  });
}
