import type { Rng } from '../../../../services/rng';
import { pickRandom, shuffle } from '../../../../services/rng';

/**
 * Shared building blocks for procedural question generators (maths,
 * languages, EVS, GK, computer). Every helper guarantees the answer is in
 * the options exactly once and that no option repeats.
 */
export interface GeneratedItem {
  question: string;
  visual: string;
  answer: string;
  options: string[];
  /**
   * Content identity for fact questions whose wording already pins down
   * the fact ("Where does a dog live?"): the same fact with reshuffled
   * options must count as a repeat, not as a new question.
   */
  key?: string;
  /** Read aloud when shown — must never contain the answer. */
  speakText?: string;
  speakLang?: string;
}

export type Gen = (rng: Rng) => GeneratedItem;

/** Shuffled options with the answer exactly once and no duplicates. */
export function finalize(
  rng: Rng,
  answer: string,
  distractors: readonly string[],
  size = 4,
): string[] {
  const set = new Set<string>([answer]);
  for (const d of shuffle(rng, distractors)) {
    if (set.size >= size) break;
    set.add(d);
  }
  return shuffle(rng, [...set]);
}

/** A fact question: options come from `pool` minus the answer. */
export function mcq(
  rng: Rng,
  question: string,
  visual: string,
  answer: string,
  pool: readonly string[],
  size = 4,
): GeneratedItem {
  return {
    question,
    visual,
    answer,
    options: finalize(
      rng,
      answer,
      pool.filter((p) => p !== answer),
      size,
    ),
    key: `${question}||${answer}`,
  };
}

/** "Which of these is a …?" — one from `yes`, the rest from `no`. */
export function oneOf(
  rng: Rng,
  question: string,
  visual: string,
  yes: readonly string[],
  no: readonly string[],
  size = 4,
): GeneratedItem {
  const answer = pickRandom(rng, yes);
  return {
    question,
    visual,
    answer,
    options: finalize(
      rng,
      answer,
      no.filter((n) => !yes.includes(n)),
      size,
    ),
  };
}

/** "Which one is the odd one out?" — group members plus one outsider. */
export function oddOneOut(
  rng: Rng,
  question: string,
  visual: string,
  group: readonly string[],
  outsiders: readonly string[],
  size = 4,
): GeneratedItem {
  const answer = pickRandom(
    rng,
    outsiders.filter((o) => !group.includes(o)),
  );
  const rest = shuffle(rng, group).slice(0, size - 1);
  return { question, visual, answer, options: shuffle(rng, [answer, ...rest]) };
}

/**
 * Ask one field of a fact row given another (forward or reverse lookup).
 * Distractors never include any value that would also be a right answer
 * for the asked key (e.g. "Whose baby is a cub?" never offers Tiger as a
 * wrong choice next to Lion).
 */
export function factPair<T>(
  rng: Rng,
  rows: readonly T[],
  from: (r: T) => string | undefined,
  to: (r: T) => string | undefined,
): { row: T; given: string; answer: string; distractors: string[] } {
  const usable = rows.filter((r) => from(r) && to(r));
  const row = pickRandom(rng, usable);
  const given = from(row)!;
  const answer = to(row)!;
  const correct = new Set(usable.filter((r) => from(r) === given).map((r) => to(r)!));
  const distractors = [...new Set(usable.map((r) => to(r)!).filter((v) => !correct.has(v)))];
  return { row, given, answer, distractors };
}

/** Speech text for a fill-in question: the blank is read as a pause. */
export function speakable(question: string): string {
  return question.replace(/_+/g, '…').replace(/\s+/g, ' ').trim();
}
