import { expect, test } from 'vitest';
import { points, rank, scoreRound } from '../src/lib/scoring';
import { dailyNumber, dailySeed, jstDate } from '../src/lib/daily';
import { shareText } from '../src/lib/share';
import { createStorage } from '../src/lib/storage';

test('streaks reset after misses, cap at +100 and double on Q10', () => {
  expect([1, 2, 5, 6, 7].map(s => points(true, s, 2))).toEqual([100, 120, 180, 200, 200]);
  expect(points(false, 5, 10)).toBe(0);
  expect(points(true, 4, 10)).toBe(320);
  expect(scoreRound([true, true, false, true])).toBe(320);
  expect(scoreRound(Array(10).fill(true))).toBe(1900);
});

test('every rank boundary', () => {
  expect(Array.from({ length: 11 }, (_, i) => rank(i).lake)).toEqual([
    ...Array(4).fill('Useless Lake'), 'Odd Lake', 'Odd Lake', 'Okay Lake', 'Okay Lake',
    'Eureka Lake', 'Eureka Lake', 'Pekwachnamaykoskwaskwaypinwanik Lake']);
});

test('JST day change advances the daily seed and number', () => {
  const dates = ['2026-12-03T14:59:00Z', '2026-12-03T15:00:00Z'].map(t => jstDate(new Date(t)));
  expect(dates.map(d => dailyNumber(d))).toEqual([1, 2]);
  expect(dates.map(d => dailySeed(d))).toEqual(['daily-2026-12-03', 'daily-2026-12-04']);
});

test('share text matches the published example', () => {
  const answers = Array.from({ length: 10 }, (_, i) => i !== 2 && i !== 6);
  expect(shareText(answers, 12)).toBe(['Lake or Fake? カナダ変な湖クイズ デイリー#12',
    '8/10 🟩🟩🟥🟩🟩🟩🟥🟩🟩🟩', '称号: Eureka Lake級',
    'https://toshtosh2024.github.io/canada-lake-or-fake/'].join('\n'));
  expect(shareText(answers)).toContain('フリープレイ');
});

test('discoveries, first daily result and statistics survive storage failures', () => {
  const backing = new Map<string, string>();
  let broken = false;
  const backend = {
    getItem: (k: string) => backing.get(k) ?? null,
    setItem(k: string, v: string) { if (broken) throw Error('quota'); backing.set(k, v); },
  };
  const store = createStorage(backend);
  store.discover('real', ['This Lake']);
  expect(createStorage(backend).discovered('real')).toEqual(new Set(['This Lake']));
  expect(backing.has('lof:v1:real')).toBe(true);
  broken = true;
  store.discover('real', ['This Lake', 'That Lake']);
  expect(store.discovered('real').size).toBe(2);
  expect(store.discovered('fake').size).toBe(0);
  const answers = Array(10).fill(true);
  expect(store.saveDaily('2026-12-03', answers)).toBe(true);
  expect(store.saveDaily('2026-12-03', Array(10).fill(false))).toBe(false);
  expect(store.dailyResult('2026-12-03')).toEqual(answers);
  store.recordPlay(answers);
  expect(store.stats()).toEqual({ plays: 1, correct: 10, bestScore: 1900 });
});
