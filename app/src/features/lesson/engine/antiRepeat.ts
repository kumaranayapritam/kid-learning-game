import type { Rng } from '../../../services/rng';
import { shuffle } from '../../../services/rng';
import type { Question } from './types';

/**
 * Content fingerprint: equation (arithmetic) or visual, plus the answer.
 * Two questions with the same key never appear in one session, even when
 * generated under different ids/prompts. Ported from v1.
 */
export function getContentKey(question: Question): string {
  if (question.dedupeKey) return question.dedupeKey;
  const base = question.equation ?? question.visual;
  const ans = Array.isArray(question.answer) ? question.answer.join('') : String(question.answer);
  return `${base}||${ans}`;
}

/**
 * Short stable hash (FNV-1a, base36) of a content key. Seen-history is
 * persisted per child per module, so storing hashes instead of full
 * question text keeps localStorage small.
 */
export function hashKey(key: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** How many recent questions per module we remember. */
export const MAX_HISTORY_PER_MODULE = 200;

function answerOf(q: Question): string {
  return Array.isArray(q.answer) ? q.answer.join('') : String(q.answer);
}

/**
 * Pick from `pool` preferring never-seen content (random order), then the
 * least-recently-seen. Never resets to "everything is new", so the
 * questions a child just played cannot come straight back.
 */
function pickFresh(
  pool: readonly Question[],
  recency: ReadonlyMap<string, number>,
  count: number,
  rng: Rng,
): Question[] {
  const unseen: Question[] = [];
  const seen: Question[] = [];
  for (const q of pool) {
    (recency.has(hashKey(getContentKey(q))) ? seen : unseen).push(q);
  }
  const picks = shuffle(rng, unseen).slice(0, count);
  if (picks.length < count && seen.length > 0) {
    // Oldest first; shuffle within the oldest slice so the fallback order
    // still varies from session to session.
    const byAge = [...seen].sort(
      (a, b) =>
        recency.get(hashKey(getContentKey(a)))! - recency.get(hashKey(getContentKey(b)))!,
    );
    const need = count - picks.length;
    // Only the older half is eligible, so the most recent session can
    // never come straight back even in a small module.
    const window = byAge.slice(0, Math.max(need, Math.floor(byAge.length / 2)));
    picks.push(...shuffle(rng, window).slice(0, need));
  }
  return picks;
}

/**
 * Reorder so the same answer never appears twice in a row (e.g. "7"
 * twice running feels like a repeat to a child) when that is possible.
 */
function spreadAnswers(questions: Question[]): Question[] {
  const out: Question[] = [];
  const rest = [...questions];
  while (rest.length > 0) {
    const prev = out.length > 0 ? answerOf(out[out.length - 1]!) : null;
    const idx = rest.findIndex((q) => answerOf(q) !== prev);
    out.push(rest.splice(idx === -1 ? 0 : idx, 1)[0]!);
  }
  return out;
}

/**
 * Pick `count` questions for a session.
 *
 * - Content never repeats within a session (duplicates collapse by key).
 * - `history` is the child's recently-seen hashed keys for this module,
 *   oldest → newest. Unseen content is preferred; once everything has been
 *   seen, the least-recently-seen comes back first. `history` is mutated
 *   (picked keys move to the end, capped at MAX_HISTORY_PER_MODULE).
 * - When a bank mixes authored and procedurally generated questions, the
 *   session is roughly half authored so curated content keeps rotating
 *   in instead of being crowded out by endless generated items.
 */
export function pickQuestionsForSession(
  bank: readonly Question[],
  history: string[],
  count: number,
  rng: Rng,
): Question[] {
  const uniqueMap = new Map<string, Question>();
  for (const question of bank) {
    const key = getContentKey(question);
    if (!uniqueMap.has(key)) uniqueMap.set(key, question);
  }
  const all = [...uniqueMap.values()];
  const recency = new Map<string, number>();
  history.forEach((h, i) => recency.set(h, i));

  const curated = all.filter((q) => !q.procedural);
  const generated = all.filter((q) => q.procedural);

  let picks: Question[];
  if (generated.length === 0 || curated.length === 0) {
    picks = pickFresh(all, recency, count, rng);
  } else {
    const curatedTarget = Math.min(curated.length, Math.ceil(count / 2));
    const fromCurated = pickFresh(curated, recency, curatedTarget, rng);
    const fromGenerated = pickFresh(generated, recency, count - fromCurated.length, rng);
    picks = [...fromCurated, ...fromGenerated];
    if (picks.length < count) {
      const chosen = new Set(picks);
      picks.push(
        ...pickFresh(
          curated.filter((q) => !chosen.has(q)),
          recency,
          count - picks.length,
          rng,
        ),
      );
    }
    picks = shuffle(rng, picks);
  }

  // Move picked keys to the newest end of the history, then cap it.
  const pickedHashes = picks.map((q) => hashKey(getContentKey(q)));
  const pickedSet = new Set(pickedHashes);
  const kept = history.filter((h) => !pickedSet.has(h));
  kept.push(...pickedHashes);
  history.splice(0, history.length, ...kept.slice(-MAX_HISTORY_PER_MODULE));

  return spreadAnswers(picks);
}
