import { expect, test, vi } from 'vitest';
import { checkLake, checkerName, distinctive, exactName } from '../src/lib/cgndb';

const item = { id: 'ABC', name: "King's Lake", status: { code: 'official' }, concise: { code: 'LAKE' },
  province: { code: 46 }, latitude: 55, longitude: -96, bbox: [-97, 54, -95, 56], decision: '1970-01-01' };

test('normalizes generic words, punctuation and whitespace', () => {
  expect(checkerName('  Banana ')).toBe('Banana Lake');
  expect(checkerName('Snowflake')).toBe('Snowflake Lake');
  expect(checkerName(' Lac   Bleu ')).toBe('Lac Bleu');
  expect(checkerName('Étang Bleu')).toBe('Étang Bleu');
  expect(checkerName('Small Ponds')).toBe('Small Ponds');
  expect(exactName("King's Lake")).toBe(exactName('KING’S  LAKE'));
  expect(exactName('Kingslake')).toBe(exactName('Kings Lake'));
  expect(distinctive("Lac de l’Été!")).toBe('ete');
  expect(distinctive('Whoops! Lake')).toBe('whoops');
});

test('counts official lake matches, limits displayed items and formats links', async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ items: [
    ...Array(12).fill(item), { ...item, status: { code: 'former' } }, { ...item, concise: { code: 'MTN' } },
  ] }));
  const result = await checkLake('King’s', ['Kings Lake'], fetcher);
  expect(fetcher).toHaveBeenCalledWith(expect.stringMatching(/King%E2%80%99s%20Lake&num=500$/),
    { signal: expect.any(AbortSignal) });
  expect(result).toMatchObject({ ok: true, count: 12, inQuiz: true, similar: [] });
  if (!result.ok) throw Error(result.message);
  expect(result.matches).toHaveLength(10);
  expect(result.matches[0]).toMatchObject({ province: 'MB', decision: item.decision,
    officialUrl: expect.stringContaining('/ABC.html'), mapUrl: expect.stringContaining('mlat=55') });
});

test('similar results contain the distinctive part, limited to five', async () => {
  const items = [...Array(8).fill({ ...item, name: 'Little Banana Pond' }), item];
  const result = await checkLake('Banana', [], async () => Response.json({ items }));
  expect(result).toMatchObject({ ok: true, count: 0, matches: [] });
  if (!result.ok) throw Error(result.message);
  expect(result.similar.map(r => r.name)).toEqual(Array(5).fill('Little Banana Pond'));
});

test('timeout aborts the pending fetch after ten seconds', async () => {
  vi.useFakeTimers();
  try {
    const fetcher: typeof fetch = (_, init) => new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    });
    const pending = checkLake('Banana', [], fetcher);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await pending).toMatchObject({ ok: false, message: expect.stringContaining('接続できません') });
  } finally { vi.useRealTimers(); }
});
