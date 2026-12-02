import type { FakeLake, Lake, LakeData, Question, RealLake } from '../types';
import { pick, seededRandom, shuffle, weightedPick } from './rng';

export function generateRound(data: LakeData, seed: string, seen: ReadonlySet<string> = new Set(),
  unseenWeight = 3): Question[] {
  const random = seededRandom(seed);
  const special = pick(data.specials, random);
  const used = new Set([...special.options, ...(special.refs ?? [])]);
  const options = shuffle(special.options, random);
  const answer = special.ask === 'custom' ? special.options[special.answerIndex]
    : special.options.find(name => data[special.ask === 'real' ? 'real' : 'fake'].some(l => l.name === name));
  if (answer === undefined) throw new Error('Missing special answer: ' + special.id);

  function draw<T extends Lake>(pool: T[]): T {
    const lake = weightedPick(pool.filter(l => !used.has(l.name)),
      l => seen.has(l.name) ? 1 : unseenWeight, random);
    used.add(lake.name);
    return lake;
  }

  function triple(type: 'pickReal' | 'pickFake'): Question {
    const pair = random() < 0.5;
    const reals = data.real.filter(lake => !used.has(lake.name));
    const available = new Set(reals.map(lake => lake.name));
    const fake = draw(pair ? data.fake.filter(f => f.rivals.some(name => available.has(name))) : data.fake);
    const real = draw(reals.filter(r => fake.rivals.includes(r.name) === pair));
    const third = type === 'pickReal'
      ? draw(data.fake.filter(f => pair || !f.rivals.includes(real.name)))
      : draw(reals.filter(r => pair || !fake.rivals.includes(r.name)));
    const choices = shuffle<RealLake | FakeLake>([real, fake, third], random);
    return { type, options: choices, answerIndex: choices.indexOf(type === 'pickReal' ? real : fake) };
  }

  const realCount = random() < 0.5 ? 3 : 4;
  const singles = shuffle(Array.from({ length: 7 }, (_, i) => i < realCount), random);
  const questions: Question[] = [];
  for (let number = 1; number <= 9; number++) {
    if (number === 4 || number === 7) questions.push(triple(number === 4 ? 'pickReal' : 'pickFake'));
    else {
      const isReal = singles.pop()!;
      questions.push({ type: 'single', isReal, lake: isReal ? draw(data.real) : draw(data.fake) });
    }
  }
  questions.push({ type: 'special', special, options, answerIndex: options.indexOf(answer) });
  return questions;
}
