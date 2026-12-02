import { distinctive, selectNearMisses } from '../src/lib/names';
import { expect, test } from 'vitest';
import data from '../src/data/lakes.json';
import real from '../data/source/real.json';
import fake from '../data/source/fake.json';
import specials from '../data/source/specials.json';
import { categories } from '../src/lib/labels';

test('generated records preserve curated fields and contain CGNDB evidence', () => {
  expect(data.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(data.real).toHaveLength(134);
  expect(data.fake).toHaveLength(111);
  expect(data.specials).toHaveLength(11);
  expect(data.specials).toEqual(specials);
  const names = new Set(data.real.map(l => l.name));
  expect(new Set([...data.fake, ...data.real].map(l => l.name)).size).toBe(245);
  data.real.forEach((lake, i) => {
    const { cgndbId, ...fields } = real[i];
    expect(lake).toMatchObject({ ...fields, id: cgndbId });
    expect(categories[lake.category]).toBeTruthy();
    expect(lake.lat).toBeGreaterThanOrEqual(-90);
    expect(lake.lat).toBeLessThanOrEqual(90);
    expect(lake.lon).toBeGreaterThanOrEqual(-180);
    expect(lake.lon).toBeLessThanOrEqual(180);
    expect(lake.province).toMatch(/^([A-Z]{2}|\d+)$/);
    expect(lake.bbox).toHaveLength(4);
    expect(lake.bbox.every(Number.isFinite)).toBe(true);
    expect(lake.decision).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(lake.location === null || typeof lake.location === 'string').toBe(true);
    expect(Number.isInteger(lake.sameNameCount)).toBe(true);
    expect(lake.sameNameCount).toBeGreaterThanOrEqual(1);
  });
  data.fake.forEach((lake, i) => {
    expect(lake).toMatchObject(fake[i]);
    expect(categories[lake.category]).toBeTruthy();
    expect(lake.rivals.every(n => names.has(n))).toBe(true);
    expect(lake.nearMisses.length).toBeLessThanOrEqual(3);
    for (const near of lake.nearMisses)
      expect([near.id, near.name, near.concise, near.province].every(Boolean)).toBe(true);
  });
});

test('generated near misses contain the whole distinctive phrase', () => {
  for (const lake of data.fake) {
    const phrase = distinctive(lake.name).split(' ');
    for (const near of lake.nearMisses) {
      const tokens = distinctive(near.name).split(' ');
      expect(tokens.some((_, i) => phrase.every((word, j) => tokens[i + j] === word)), near.name).toBe(true);
    }
  }
});

test('near misses skip unofficial and partial matches before applying the limit', () => {
  const features = ['Chin Hill', 'Hi Channel', 'Hi Hill', 'Upper Hi River', 'Hi Cove', 'Hi Peak']
    .map((name, i) => ({ id: String(i), name, status: { code: i === 1 ? 'former' : 'official' },
      concise: { code: 'MTN' }, province: { code: 35 } }));
  expect(selectNearMisses(features, distinctive('Hi Lake')).map(item => item.name))
    .toEqual(['Hi Hill', 'Upper Hi River', 'Hi Cove']);
});
