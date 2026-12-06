import type { LessonModule } from '../../../../content/schema';
import type { Rng } from '../../../../services/rng';
import { shuffle } from '../../../../services/rng';
import type { Question } from '../types';
import { generateProceduralItems, proceduralKey } from './procedural';
import { makeQuestionId } from './support';

type ScienceMcqModule = Extract<LessonModule, { type: 'scienceMcq' }>;
type RhymeCompleteModule = Extract<LessonModule, { type: 'rhymeComplete' }>;
type HindiPoemModule = Extract<LessonModule, { type: 'hindiPoem' }>;

/** Fresh generated questions added per session for modules with generators. */
export const PROCEDURAL_PER_SESSION = 60;

/**
 * Generic authored-MCQ generator (science, GK, computer, mental math, …).
 * Modules that list `generators` also get a fresh batch of procedurally
 * generated questions every session (unlimited variety for number topics).
 */
export function generateScienceMcqBank(module: ScienceMcqModule, rng: Rng): Question[] {
  const authored = generateAuthoredMcqs(module, rng);
  if (!module.generators?.length) return authored;
  const exclude = new Set(module.items.map((i) => i.question));
  const generated = generateProceduralItems(
    module.generators,
    rng,
    PROCEDURAL_PER_SESSION,
    exclude,
  );
  return [
    ...authored,
    ...generated.map((item, gi) => ({
      id: makeQuestionId(module.id, 'gen', gi),
      kind: 'mcq' as const,
      prompt: item.question,
      visual: item.visual,
      answer: item.answer,
      options: item.options,
      dedupeKey: proceduralKey(item),
      procedural: true,
      ...(item.speakText ? { speakText: item.speakText, speakLang: item.speakLang } : {}),
    })),
  ];
}

function generateAuthoredMcqs(module: ScienceMcqModule, rng: Rng): Question[] {
  return module.items.map((item, ii) => ({
    id: makeQuestionId(module.id, ii),
    kind: 'mcq' as const,
    prompt: item.question,
    visual: item.visual,
    ...(item.image ? { image: item.image } : {}),
    answer: item.answer,
    options: shuffle(rng, [...item.options]),
    // The question text is the real content here; keying on the (often
    // shared, decorative) visual made v1 collapse distinct questions.
    dedupeKey: `${item.question}||${item.answer}`,
    // v1 ignored these authored hints; v2 speaks them when present.
    ...(item.speakText ? { speakText: item.speakText, speakLang: item.speakLang } : {}),
  }));
}

/**
 * Rhyme lines are read aloud as soon as the question shows, so the missing
 * word is spoken as a pause — otherwise the audio gives the answer away.
 */
export function maskAnswer(speakText: string, answer: string): string {
  const escaped = answer.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return escaped ? speakText.replace(new RegExp(escaped, 'giu'), '…') : speakText;
}

export function generateRhymeBank(module: RhymeCompleteModule, rng: Rng): Question[] {
  const basePrompt = module.completePrompt ?? '🎵 Complete the rhyme!';
  return module.items.map((item, ii) => ({
    id: makeQuestionId(module.id, ii),
    kind: 'mcq' as const,
    prompt: item.emoji ? `${item.emoji}  ${basePrompt}` : basePrompt,
    visual: item.lines,
    answer: item.answer,
    options: shuffle(rng, [...item.options]),
    speakText: maskAnswer(item.speakText, item.answer),
    speakLang: item.speakLang ?? 'en-US',
    isRhyme: true,
  }));
}

export function generateHindiPoemBank(module: HindiPoemModule, rng: Rng): Question[] {
  const basePrompt = module.completePrompt ?? '🎵 कविता पूरी करो!';
  return module.items.map((item, ii) => ({
    id: makeQuestionId(module.id, ii),
    kind: 'mcq' as const,
    prompt: item.emoji ? `${item.emoji}  ${basePrompt}` : basePrompt,
    visual: item.lines,
    answer: item.answer,
    options: shuffle(rng, [...item.options]),
    speakText: maskAnswer(item.speakText, item.answer),
    speakLang: 'hi-IN',
    isRhyme: true,
  }));
}
