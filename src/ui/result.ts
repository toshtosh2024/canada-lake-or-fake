import { rank, scoreRound } from '../lib/scoring';
import { shareText } from '../lib/share';
import type { Question } from '../types';
import { app, button, el, entries, lakeName, link, official, questionEntries, summary } from './common';

export function share(answers: boolean[], number?: number, practice = false) {
  const box = el('div', 'share');
  const fallback = el('div');
  const text = shareText(answers, number).replace(/(デイリー#\d+)/, practice ? '$1（練習）' : '$1');
  const toast = el('span', 'toast');
  toast.setAttribute('role', 'status');
  box.append(button('結果をシェア', async () => {
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch { /* Offer clipboard and X. */ }
    }
    fallback.replaceChildren(link('X でシェア', 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text)));
    try {
      await navigator.clipboard.writeText(text);
      toast.textContent = '結果をコピーしました';
      setTimeout(() => { toast.textContent = ''; }, 2600);
    } catch {
      const field = el('textarea');
      field.readOnly = true;
      field.value = text;
      field.setAttribute('aria-label', '手動コピー用のシェア文');
      fallback.append(field);
      field.select();
    }
  }, 'btn primary'), fallback, toast);
  return box;
}

export function result(questions: Question[], answers: boolean[], mode: string, again: () => void, number?: number, practice = false) {
  const correct = answers.filter(Boolean).length;
  const title = rank(correct);
  const lake = entries.get(title.lake)!;
  const box = el('section', 'panel result');
  box.append(el('small', '', mode), el('h1', '', '調査結果'), el('strong', 'total', correct + '/10'),
    el('p', '', scoreRound(answers) + ' 点'), el('p', 'grid', answers.map(a => a ? '🟩' : '🟥').join('')),
    el('h2', '', 'あなたの称号'), lakeName(title.lake), el('p', '', '級（' + title.ja + '）'));
  if ('id' in lake) box.append(official(lake.id, 'この称号の湖も実在します ↗'));
  box.append(share(answers, number, practice));
  app.append(box, button(practice || number !== undefined ? '練習でもう一度' : 'もう一度', again), link('図鑑へ', '#/zukan', 'btn'), link('タイトルへ', '#/', 'btn'),
    el('h2', '', '10問の振り返り'));
  questions.forEach((q, i) => {
    const section = el('section', 'panel');
    section.append(el('b', '', 'Q' + (i + 1) + '　' + (answers[i] ? '✓ 正解' : '✗ 不正解')));
    if (q.type === 'special') section.append(el('p', '', q.special.prompt), el('p', '', q.special.explain));
    questionEntries(q).forEach(l => section.append(summary(l)));
    app.append(section);
  });
}
