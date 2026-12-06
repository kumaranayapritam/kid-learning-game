import { describe, expect, it } from 'vitest';
import { LESSON_SUBJECTS } from '../../../../content';
import { mulberry32 } from '../../../../services/rng';
import { EVS_GENERATORS } from './evsGenerators';
import {
  HINDI_NUMBER_NAMES,
  KANNADA_ANIMALS,
  KANNADA_NUMBER_NAMES,
  LANGUAGE_GENERATORS,
  toDevanagariDigits,
  toKannadaDigits,
} from './languageGenerators';
import { generateScienceMcqBank, maskAnswer } from './mcqAndRhymes';
import { MAX_PER_WORDING, generateProceduralItems } from './procedural';

const FACT_GENERATORS = { ...LANGUAGE_GENERATORS, ...EVS_GENERATORS };

function moduleById(subjectId: string, moduleId: string) {
  const m = LESSON_SUBJECTS.find((s) => s.id === subjectId)?.modules.find((x) => x.id === moduleId);
  if (!m) throw new Error(`${subjectId}/${moduleId} missing`);
  return m;
}

describe.each(Object.entries(FACT_GENERATORS))('fact generator %s', (_name, gen) => {
  it('never reads the answer aloud and has clean text', () => {
    const rng = mulberry32(99);
    for (let i = 0; i < 300; i += 1) {
      const item = gen(rng);
      expect(`${item.question} ${item.visual} ${item.options.join(' ')}`).not.toMatch(
        /undefined|NaN|\[object/,
      );
      // No "a elephant" / "a owl" slips in English wording.
      expect(item.question, item.question).not.toMatch(/\ba [aeiou]/);
      if (item.speakText && !item.question.includes(item.answer)) {
        expect(item.speakText, item.question).not.toContain(item.answer);
      }
    }
  });
});

describe('Hindi number names', () => {
  it('cover 0–100', () => {
    expect(HINDI_NUMBER_NAMES).toHaveLength(101);
    expect(new Set(HINDI_NUMBER_NAMES).size).toBe(101);
    expect(HINDI_NUMBER_NAMES[50]).toBe('पचास');
    expect(HINDI_NUMBER_NAMES[100]).toBe('सौ');
  });

  it('agree with every authored Hindi number', () => {
    const ginti = moduleById('hindi', 'hin_ginti');
    if (ginti.type !== 'scienceMcq') throw new Error('type');
    for (const item of ginti.items) {
      const word = item.question.match(/"(.+?)"/)?.[1];
      if (!word || !/^\d+$/.test(item.answer)) continue;
      expect(HINDI_NUMBER_NAMES[Number(item.answer)], item.question).toBe(word);
    }
    const pics = moduleById('hindi', 'hin_numbers');
    if (pics.type !== 'hindiPictureWord') throw new Error('type');
    pics.items.forEach((item, n) => expect(HINDI_NUMBER_NAMES[n], item.word).toBe(item.word));
  });

  it('converts to Devanagari and Kannada digits', () => {
    expect(toDevanagariDigits(47)).toBe('४७');
    expect(toDevanagariDigits(100)).toBe('१००');
    expect(toKannadaDigits(47)).toBe('೪೭');
    expect(toKannadaDigits(9)).toBe('೯');
  });
});

describe('Kannada tables agree with authored content', () => {
  it('number names', () => {
    const pics = moduleById('kannada', 'kan_numbers');
    if (pics.type !== 'kannadaPictureWord') throw new Error('type');
    pics.items.forEach((item, n) => expect(KANNADA_NUMBER_NAMES[n], item.word).toBe(item.word));
    const tens = moduleById('kannada', 'kan_numbers_100');
    if (tens.type !== 'scienceMcq') throw new Error('type');
    for (const item of tens.items) {
      const word = item.question.match(/"(.+?)"/)?.[1];
      if (word && /^\d+$/.test(item.answer)) {
        expect(KANNADA_NUMBER_NAMES[Number(item.answer)], item.question).toBe(word);
      }
    }
  });

  it('animal words', () => {
    const prani = moduleById('kannada', 'kan_prani_padagalu');
    if (prani.type !== 'scienceMcq') throw new Error('type');
    for (const item of prani.items) {
      const word = item.question.match(/"(.+?)"/)?.[1];
      const row = KANNADA_ANIMALS.find((r) => r[1] === word);
      expect(row?.[2], item.question).toBe(item.answer);
    }
  });
});

describe('every non-maths MCQ module draws fresh questions', () => {
  const subjects = ['english', 'hindi', 'kannada', 'science', 'gk', 'computer'];

  it('modules with generators add a generated batch to their bank', () => {
    let wired = 0;
    for (const subject of LESSON_SUBJECTS.filter((s) => subjects.includes(s.id))) {
      for (const module of subject.modules) {
        if (module.type !== 'scienceMcq' || !module.generators) continue;
        wired += 1;
        const bank = generateScienceMcqBank(module, mulberry32(3));
        expect(bank.filter((q) => q.procedural).length, module.id).toBeGreaterThanOrEqual(4);
      }
    }
    expect(wired).toBeGreaterThanOrEqual(45);
  });

  it('caps how often one wording appears in a batch', () => {
    const items = generateProceduralItems(['evsHabits'], mulberry32(5), 60);
    const counts = new Map<string, number>();
    for (const i of items) {
      const k = `${i.question}||${i.visual}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    for (const n of counts.values()) expect(n).toBeLessThanOrEqual(MAX_PER_WORDING);
  });
});

describe('spoken text never gives the answer away', () => {
  it('authored MCQs speak only the question', () => {
    for (const subject of LESSON_SUBJECTS) {
      for (const module of subject.modules) {
        if (module.type !== 'scienceMcq') continue;
        for (const item of module.items) {
          if (!item.speakText || item.question.includes(item.answer)) continue;
          expect(item.speakText, `${module.id}: ${item.question}`).not.toContain(item.answer);
        }
      }
    }
  });

  it('rhymes speak the missing word as a pause', () => {
    expect(maskAnswer('Twinkle twinkle little Star', 'star')).toBe('Twinkle twinkle little …');
    expect(maskAnswer('काठी पे घोड़ा', 'घोड़ा')).toBe('काठी पे …');
  });
});
