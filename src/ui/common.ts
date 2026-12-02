import generated from '../data/lakes.json';
import { createStorage } from '../lib/storage';
import { provinceLabel } from '../lib/labels';
import { geonames, mapUrl } from '../lib/names';
import type { LakeData, FakeLake, RealLake, Question } from '../types';

export const data = generated as LakeData;
export const store = createStorage();
export type Entry = RealLake | FakeLake;
export const entries = new Map<string, Entry>([...data.real, ...data.fake].map(l => [l.name, l]));
export const app = document.querySelector<HTMLElement>('#app')!;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', content = '') {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (content) node.textContent = content;
  return node;
}
export function button(label: string, click: () => void, cls = 'btn') {
  const b = el('button', cls, label);
  b.type = 'button';
  b.onclick = click;
  return b;
}
export function link(label: string, href: string, cls = '') {
  const a = el('a', cls, label);
  a.href = href;
  if (href.startsWith('https:')) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  return a;
}
export function lakeName(name: string) {
  const n = el('span', 'lake' + (name.length > 22 ? ' long' : ''), name);
  n.lang = 'en';
  return n;
}
export function official(id: string, label = '📜 公式データ') {
  return link(label, geonames + '/' + encodeURIComponent(id) + '.html');
}
export const province = (code: string) => provinceLabel(code) + '（' + code + '）';
export function footer() {
  const f = el('footer');
  f.append(el('b', '', 'データ出典'), el('p', '', 'Canadian Geographical Names Database（Natural Resources Canada）'),
    el('p', '', '確認日 ' + data.verifiedAt),
    link('Contains information licensed under the Open Government Licence – Canada.', 'https://open.canada.ca/en/open-government-licence-canada'),
    el('p', '', '地図 © OpenStreetMap contributors'), el('p', '', 'ファン制作の非公式ゲームで、カナダ政府とは関係ありません'));
  return f;
}
export function details(l: RealLake) {
  const box = el('div', 'details');
  box.append(el('p', '', province(l.province)), el('p', '', '名称決定日　' + l.decision),
    el('p', '', '所在　' + (l.location || '記載なし')));
  if (l.sameNameCount > 1) box.append(el('p', '', 'カナダ全土に同名の公式な湖が ' + l.sameNameCount + ' か所'));
  if (l.note) box.append(el('p', 'note', l.note));
  const map = el('div');
  const toggle = button('🗺 地図', () => {
    if (map.childElementCount) map.replaceChildren();
    else {
      const frame = el('iframe');
      frame.title = l.name + ' の地図';
      const params = new URLSearchParams({ bbox: l.bbox.join(','), layer: 'mapnik', marker: [l.lat, l.lon].join(',') });
      frame.src = 'https://www.openstreetmap.org/export/embed.html?' + params;
      map.append(frame, link('OpenStreetMap で開く', mapUrl(l.lat, l.lon)));
    }
    toggle.setAttribute('aria-expanded', String(Boolean(map.childElementCount)));
  }, 'text-btn');
  toggle.setAttribute('aria-expanded', 'false');
  const actions = el('div', 'links');
  actions.append(toggle, official(l.id));
  box.append(actions, map);
  return box;
}
export function questionEntries(q: Question): Entry[] {
  if (q.type === 'single') return [q.lake];
  if (q.type !== 'special') return q.options;
  return (q.special.refs ?? q.options).map(name => entries.get(name)!);
}
export function summary(l: Entry) {
  const row = el('div', 'summary');
  row.append(lakeName(l.name), el('span', 'meta', ('id' in l ? '✓ 実在 · ' + provinceLabel(l.province) : '✗ 架空') + ' ／ ' + l.ja));
  return row;
}
