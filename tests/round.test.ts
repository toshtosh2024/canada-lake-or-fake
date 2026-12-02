import { expect, test } from 'vitest';
import json from '../src/data/lakes.json';
import type { LakeData } from '../src/types';
import { generateRound } from '../src/lib/round';
import { pick, seededRandom, shuffle, weightedPick } from '../src/lib/rng';

const data = json as LakeData;
const real = new Set(data.real.map(l => l.name));
const fake = new Map(data.fake.map(l => [l.name, l]));

test('seeded draws are repeatable and respect weights', () => {
  expect(generateRound(data, 'today')).toEqual(generateRound(data, 'today'));
  expect(generateRound(data, 'today')).not.toEqual(generateRound(data, 'tomorrow'));
  const random = seededRandom('example');
  const items = [1, 2, 3];
  expect(shuffle(items, random).sort()).toEqual(items);
  expect(items).toContain(pick(items, random));
  expect(weightedPick(items, n => Number(n === 2), random)).toBe(2);
});

test('1000 rounds preserve the schedule, exclusions, answers and rival frequencies', () => {
  const pairs = [0, 0];
  const finals = new Set<string>();
  const realCounts = new Set<number>();
  for (let seed = 0; seed < 1000; seed++) {
    const round = generateRound(data, String(seed));
    expect(round.map(q => q.type)).toEqual(['single', 'single', 'single', 'pickReal', 'single',
      'single', 'pickFake', 'single', 'single', 'special']);
    const names: string[] = [];
    let singlesReal = 0;
    for (const q of round) {
      if (q.type === 'single') {
        expect(q.isReal).toBe(real.has(q.lake.name));
        expect(q.isReal || fake.has(q.lake.name)).toBe(true);
        names.push(q.lake.name);
        singlesReal += Number(q.isReal);
      } else if (q.type === 'special') {
        const s = q.special;
        finals.add(s.id);
        const answer = s.ask === 'custom' ? s.options[s.answerIndex]
          : s.options.find(n => s.ask === 'real' ? real.has(n) : fake.has(n));
        expect(q.options[q.answerIndex]).toBe(answer);
        expect([...q.options].sort()).toEqual([...s.options].sort());
        names.push(...new Set([...q.options, ...(s.refs ?? [])]));
      } else {
        const choices = q.options.map(l => l.name);
        expect(choices).toHaveLength(3);
        expect(choices.filter(n => real.has(n))).toHaveLength(q.type === 'pickReal' ? 1 : 2);
        expect(real.has(choices[q.answerIndex])).toBe(q.type === 'pickReal');
        if (choices.some(n => fake.get(n)?.rivals.some(r => choices.includes(r))))
          pairs[q.type === 'pickReal' ? 0 : 1]++;
        names.push(...choices);
      }
    }
    realCounts.add(singlesReal);
    expect(new Set(names).size).toBe(names.length);
  }
  expect(realCounts).toEqual(new Set([3, 4]));
  expect(finals.size).toBe(data.specials.length);
  for (const count of pairs) {
    expect(count).toBeGreaterThan(440);
    expect(count).toBeLessThan(560);
  }
});

test('free play weighting favors unseen names in the first single', () => {
  const seen = new Set([...data.real, ...data.fake].filter((_, i) => i % 2).map(l => l.name));
  let unseen = 0;
  for (let i = 0; i < 500; i++) {
    const [first] = generateRound(data, String(i), seen, 3);
    if (first.type === 'single' && !seen.has(first.lake.name)) unseen++;
  }
  expect(unseen).toBeGreaterThan(330);
  expect(unseen).toBeLessThan(420);
});
