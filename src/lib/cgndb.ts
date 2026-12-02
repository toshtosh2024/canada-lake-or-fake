import { containsWords, searchTerm, mapUrl, checkerName, distinctive, exactName, geonames, province, searchUrl } from './names';
export { checkerName, distinctive, exactName };

interface Item {
  id: string;
  name: string;
  status: { code: string };
  concise: { code: string };
  province: { code: string | number };
  latitude: number;
  longitude: number;
  bbox: number[];
  decision?: string;
}

function format(item: Item) {
  return {
    id: item.id, name: item.name, province: province(item.province.code),
    lat: item.latitude, lon: item.longitude, bbox: item.bbox, decision: item.decision,
    officialUrl: geonames + '/' + encodeURIComponent(item.id) + '.html',
    mapUrl: mapUrl(item.latitude, item.longitude),
  };
}

type Match = ReturnType<typeof format>;
export type CheckerResult =
  | { ok: true; name: string; quizKind: 'real' | 'fake' | undefined; count: number; matches: Match[]; similar: Match[] }
  | { ok: false; message: string };

type QuizNames = Record<'real' | 'fake', readonly { name: string }[]>;

export async function checkLake(input: string, quiz: QuizNames = { real: [], fake: [] },
  fetcher: typeof fetch = fetch): Promise<CheckerResult> {
  const name = checkerName(input);
  if (!searchTerm(input)) return { ok: false, message: '湖名を入力してください' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    async function search(query: string, limit: number) {
      const response = await fetcher(searchUrl(query, limit), { signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      const { items }: { items: Item[] } = await response.json();
      return items.filter(i => i.status.code === 'official' && i.concise.code === 'LAKE');
    }
    const lakes = await search(searchTerm(name), 500);
    const key = exactName(name);
    const matches = lakes.filter(i => exactName(i.name) === key);
    const part = distinctive(name);
    const similar = matches.length || !part ? [] : (await search(part, 200)).filter(i => containsWords(distinctive(i.name), part));
    const quizKind = (['real', 'fake'] as const).find(kind => quiz[kind].some(l => exactName(l.name) === key));
    return { ok: true, name, quizKind,
      count: matches.length, matches: matches.slice(0, 10).map(format), similar: similar.slice(0, 5).map(format) };
  } catch {
    return { ok: false, message: 'データベースに接続できませんでした。時間をおいてお試しください' };
  } finally { clearTimeout(timer); }
}
