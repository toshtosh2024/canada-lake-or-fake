import { scoreRound } from './scoring';

type Backend = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage(): Backend | null {
  try { return globalThis.localStorage ?? null; }
  catch { return null; }
}

export function createStorage(backend = browserStorage()) {
  const prefix = 'lof:v1:';
  const memory = new Map<string, string>();
  const memoryOnly = new Set<string>();

  function read(key: string): unknown {
    let value = memory.get(key);
    try {
      if (backend && !memoryOnly.has(key)) {
        value = backend.getItem(prefix + key) ?? undefined;
        if (value !== undefined) memory.set(key, value);
        else memory.delete(key);
      }
    } catch { /* The last readable value remains available in memory. */ }
    try { return value === undefined ? undefined : JSON.parse(value); }
    catch { return undefined; }
  }

  function write(key: string, value: unknown) {
    const serialized = JSON.stringify(value);
    memory.set(key, serialized);
    try {
      backend?.setItem(prefix + key, serialized);
      memoryOnly.delete(key);
    } catch { memoryOnly.add(key); }
  }

  function discovered(kind: 'real' | 'fake'): Set<string> {
    const value = read(kind);
    return new Set(Array.isArray(value) ? value.filter((name): name is string => typeof name === 'string') : []);
  }

  function dailyResult(date: string): boolean[] | undefined {
    const value = read('daily:' + date);
    return Array.isArray(value) && value.length === 10 && value.every(v => typeof v === 'boolean')
      ? value : undefined;
  }

  function stats() {
    const value = read('stats');
    const saved = value && typeof value === 'object' ? value : {};
    const count = (key: string) => {
      const n: unknown = Reflect.get(saved, key);
      return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : 0;
    };
    return { plays: count('plays'), correct: count('correct'), bestScore: count('bestScore') };
  }

  return {
    discovered, dailyResult, stats,
    takeSwipeHint() {
      if (read('swipeHint') || stats().plays || discovered('real').size || discovered('fake').size) return false;
      write('swipeHint', true);
      return true;
    },
    discover(kind: 'real' | 'fake', names: Iterable<string>) {
      const all = discovered(kind);
      for (const name of names) all.add(name);
      write(kind, [...all]);
    },
    saveDaily(date: string, answers: readonly boolean[]): boolean {
      if (answers.length !== 10) throw new RangeError('Expected 10 answers');
      if (dailyResult(date)) return false;
      write('daily:' + date, answers);
      return true;
    },
    recordPlay(answers: readonly boolean[]) {
      const prev = stats();
      write('stats', { plays: prev.plays + 1, correct: prev.correct + answers.filter(Boolean).length,
        bestScore: Math.max(prev.bestScore, scoreRound(answers)) });
    },
  };
}
