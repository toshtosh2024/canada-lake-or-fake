import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { jstDate } from '../src/lib/daily.ts';
import { distinctive, exactName, geonames, province, searchUrl } from '../src/lib/names.ts';

const root = new URL('../', import.meta.url);
const [real, fake, specials] = await Promise.all(['real', 'fake', 'specials'].map(async key =>
  JSON.parse(await readFile(new URL('data/source/' + key + '.json', root), 'utf8'))));
const errors = [];
const warnings = [];
const realNames = new Set(real.map(row => row.name));
const fakeNames = new Set(fake.map(row => row.name));

for (const row of fake) {
  for (const rival of row.rivals) {
    if (!realNames.has(rival)) errors.push(row.name + ': unknown rival ' + rival);
  }
}
if (new Set([...realNames, ...fakeNames]).size !== real.length + fake.length)
  errors.push('Duplicate lake name');
for (const s of specials) {
  if (s.ask === 'custom') {
    if (!s.refs?.length || !s.refs.every(name => realNames.has(name)) ||
        !Number.isInteger(s.answerIndex) || s.options[s.answerIndex] === undefined)
      errors.push(s.id + ': invalid refs or answerIndex');
  } else {
    const target = s.ask === 'real' ? realNames : fakeNames;
    if (!['real', 'fake'].includes(s.ask) || s.options.filter(name => target.has(name)).length !== 1 ||
        !s.options.every(name => realNames.has(name) || fakeNames.has(name)))
      errors.push(s.id + ': invalid choices');
  }
}

async function get(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Lake-or-Fake/1.0' }, signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return await response.json();
    } catch (error) {
      if (attempt === 3) throw new Error(url + ': ' + error.message);
      await sleep(500 * 2 ** attempt);
    }
  }
}

async function search(name) {
  const { items } = await get(searchUrl(name, 1000));
  if (!Array.isArray(items)) throw new Error('Missing search results for ' + name);
  return items;
}
const officialLake = item => item.status.code === 'official' && item.concise.code === 'LAKE';

async function verifyReal({ cgndbId, ...row }) {
  const item = await get(geonames + '/' + cgndbId + '.json');
  if (item.id !== cgndbId || item.name !== row.name || !officialLake(item))
    throw new Error('ID, official name, status or feature type mismatch');
  const sameNameCount = (await search(row.name)).filter(other =>
    other.name === row.name && officialLake(other)).length;
  if (!sameNameCount) throw new Error('Official lake missing from name search');
  return { id: cgndbId, ...row, province: province(item.province.code), lat: item.latitude,
    lon: item.longitude, bbox: item.bbox, decision: item.decision, location: item.location, sameNameCount };
}

async function verifyFake(row) {
  const query = distinctive(row.name);
  const nearMisses = [];
  for (const item of await search(query)) {
    const part = distinctive(item.name);
    const contains = (' ' + part + ' ').includes(' ' + query + ' ');
    if (exactName(item.name) === exactName(row.name) || (item.concise.code === 'LAKE' && part === query))
      errors.push(row.name + ': matched ' + item.name + ' (' + item.id + ')');
    else if (item.concise.code === 'LAKE' && contains)
      warnings.push(row.name + ': ' + item.name + ' (' + item.id + ')');
    if (part.includes(query) && item.status.code === 'official' && nearMisses.length < 3)
      nearMisses.push({ id: item.id, name: item.name, concise: item.concise.code, province: province(item.province.code) });
  }
  return { ...row, nearMisses };
}

const data = { verifiedAt: jstDate(), real: [], fake: [], specials };
const jobs = [ ['real', real, verifyReal], ['fake', fake, verifyFake] ].flatMap(([key, rows, verify]) =>
  rows.map((row, i) => async () => {
    try { data[key][i] = await verify(row); }
    catch (error) { errors.push(row.name + ': ' + error.message); }
  }));
const queue = jobs.values();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (const job of queue) await job();
}));
for (const warning of warnings.sort()) console.warn('WARN ' + warning);
for (const error of errors.sort()) console.error('ERROR ' + error);
console.log(errors.length + ' errors, ' + warnings.length + ' warnings');
if (errors.length) process.exitCode = 1;
else {
  const dir = new URL('src/data/', root);
  await mkdir(dir, { recursive: true });
  const temp = new URL('lakes.' + process.pid + '.tmp', dir);
  await writeFile(temp, JSON.stringify(data, null, 2) + '\n');
  await rename(temp, new URL('lakes.json', dir));
}
