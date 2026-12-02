import { dailyNumber, jstDate } from '../lib/daily';
import { scoreRound } from '../lib/scoring';
import { button, app, el, footer, link, store } from './common';
import { howto } from './howto';
import { share } from './result';
import landscape from './landscape.svg';

export function title() {
  const date = jstDate();
  const number = dailyNumber(date);
  const saved = store.dailyResult(date);
  const hero = el('section', 'hero');
  const art = el('img');
  art.src = landscape;
  art.alt = '';
  const logo = el('h1', 'logo', 'Lake ');
  logo.append(el('em', '', 'or'), ' Fake?');
  hero.append(art, logo, el('p', '', 'カナダに実在する変な湖クイズ'));
  const daily = el('section', 'daily-panel');
  const line = el('div', 'daily-line');
  line.append(el('b', '', 'デイリー #' + number), el('time', '', date.replaceAll('-', '.')));
  daily.append(line);
  if (saved) daily.append(el('p', '', saved.filter(Boolean).length + '/10 正解 · ' + scoreRound(saved) + ' 点'), share(saved, number));
  daily.append(link(saved ? '練習でもう一度' : 'デイリー #' + number + ' に挑戦', '#/daily', 'btn primary'));
  const nav = el('nav', 'menu');
  nav.append(link('▷　フリープレイ', '#/play', 'btn wide'), link('▤　図鑑', '#/zukan', 'btn'), link('⌕　湖名チェッカー', '#/checker', 'btn'));
  app.append(hero, daily, nav, button('ⓘ　遊び方', howto, 'how'), footer());
}
