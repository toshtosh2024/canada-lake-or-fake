import { categories } from '../lib/labels';
import { mapUrl } from '../lib/names';
import { app, button, data, el, footer, lakeName, link, official, province, store } from './common';

export function zukan() {
  const seen = store.discovered('real');
  const fakes = store.discovered('fake');
  const tabs = el('div', 'tabs');
  const cards = el('div', 'cards');
  const seenCount = data.real.filter(l => seen.has(l.name)).length;
  const progress = el('progress');
  progress.max = data.real.length;
  progress.value = seenCount;
  progress.setAttribute('aria-label', '発見した実在の湖');
  const filters = [['', 'すべて'], ...Object.entries(categories)];
  function filter(category: string) {
    Array.from(tabs.children).forEach((b, i) => b.setAttribute('aria-pressed', String(filters[i][0] === category)));
    cards.replaceChildren();
    for (const l of data.real.filter(l => !category || category === l.category)) {
      const known = seen.has(l.name);
      const card = el('article', known ? 'panel' : 'panel unknown');
      card.append(el('small', '', categories[l.category]), lakeName(known ? l.name : '？？？ Lake'));
      if (known) {
        const actions = el('div', 'links');
        actions.append(link('🗺 地図', mapUrl(l.lat, l.lon)), official(l.id));
        card.append(el('p', '', l.ja), el('p', '', province(l.province)), el('p', '', '名称決定日　' + l.decision), actions);
      }
      cards.append(card);
    }
  }
  filters.forEach(([key, label]) => tabs.append(button(label, () => filter(key), 'chip')));
  filter('');
  app.append(el('h1', '', '図鑑'), el('h2', '', '発見した実在の湖 ' + seenCount + ' / ' + data.real.length), progress, tabs, cards, el('h2', '', '見破ったフェイク'));
  const found = data.fake.filter(l => fakes.has(l.name));
  if (!found.length) app.append(el('p', '', 'まだ発見されていません。'));
  for (const l of found) {
    const card = el('article', 'panel');
    card.append(lakeName(l.name), el('span', 'meta', l.ja));
    app.append(card);
  }
  app.append(footer());
}
