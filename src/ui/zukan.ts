import { categories } from '../lib/labels';
import { app, button, data, details, el, footer, lakeName, store } from './common';

export function zukan() {
  const seen = store.discovered('real');
  const fakes = store.discovered('fake');
  const tabs = el('div', 'tabs');
  const cards = el('div', 'cards');
  const discovered = data.real.filter(l => seen.has(l.name));
  const ordered = [...discovered, ...data.real.filter(l => !seen.has(l.name))];
  const seenCount = discovered.length;
  const progress = el('progress');
  progress.max = data.real.length;
  progress.value = seenCount;
  progress.setAttribute('aria-label', '発見した実在の湖');
  const filters = [['', 'すべて'], ...Object.entries(categories)];
  function filter(category: string) {
    Array.from(tabs.children).forEach((b, i) => b.setAttribute('aria-pressed', String(filters[i][0] === category)));
    cards.replaceChildren();
    for (const l of ordered.filter(l => !category || category === l.category)) {
      const known = seen.has(l.name);
      const card = el('article', known ? 'panel' : 'panel unknown');
      card.append(el('small', '', categories[l.category]), lakeName(known ? l.name : '??? Lake'));
      if (known) card.append(el('p', '', l.ja), details(l));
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
