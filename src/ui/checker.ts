import { checkLake } from '../lib/cgndb';
import { app, data, el, footer, lakeName, link, province } from './common';

export function checker() {
  const form = el('form', 'panel');
  const label = el('label', '', '調べたい湖名（英語）');
  label.htmlFor = 'query';
  const input = el('input');
  input.id = 'query';
  input.lang = 'en';
  input.placeholder = '例：Banana';
  input.required = true;
  const submit = el('button', 'btn primary', '湖名を調べる');
  const output = el('section');
  output.setAttribute('aria-live', 'polite');
  form.append(label, input, el('p', 'meta', 'Lake などを省略すると、末尾に Lake を補います。'), submit);
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    output.replaceChildren(el('p', '', '地名データベースを検索中…'));
    const result = await checkLake(input.value, data);
    submit.disabled = false;
    output.replaceChildren();
    if (!result.ok) { output.append(el('p', 'panel', result.message)); return; }
    output.append(lakeName(result.name));
    if (result.quizKind) output.append(el('p', 'tag', result.quizKind === 'real'
      ? 'クイズに実在湖として収録' : 'クイズにフェイクとして登場（本当に存在しません）'));
    output.append(el('h2', '', result.count ? '公式登録 ' + result.count + ' 件' : '公式登録なし'));
    if (!result.count) output.append(el('p', '', 'この名前の湖はまだカナダに無いようです。'));
    if (result.similar.length) output.append(el('h3', '', '似た名前'));
    for (const match of [...result.matches, ...result.similar]) {
      const box = el('article', 'panel');
      box.append(lakeName(match.name), el('p', '', province(match.province)),
        el('p', '', '名称決定日　' + (match.decision || '記載なし')));
      const actions = el('div', 'links');
      actions.append(link('🗺 地図', match.mapUrl), link('📜 公式データ', match.officialUrl));
      box.append(actions);
      output.append(box);
    }
    const remaining = result.count - result.matches.length;
    if (remaining > 0) output.append(el('p', '', 'ほか ' + remaining + ' 件'));
  };
  app.append(el('h1', '', '湖名チェッカー'), form, output, footer());
}
