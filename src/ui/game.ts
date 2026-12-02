import { dailyNumber, dailySeed, jstDate } from '../lib/daily';
import { featureLabel, provinceLabel } from '../lib/labels';
import { generateRound } from '../lib/round';
import { scoreRound } from '../lib/scoring';
import type { Question } from '../types';
import { app, button, data, details, el, entries, lakeName, questionEntries, store, summary } from './common';
import { result } from './result';
import { enableSwipe } from './swipe';

const prompts = { single: 'この湖は実在する？', pickReal: '本物はどれ？', pickFake: 'ニセモノはどれ？' };

export function startGame(daily: boolean, restart: () => void) {
  const date = jstDate();
  const number = daily ? dailyNumber(date) : undefined;
  const practice = daily && Boolean(store.dailyResult(date));
  const mode = daily ? 'デイリー #' + number + (practice ? '（練習）' : '') : 'フリープレイ';
  const questions = daily ? generateRound(data, dailySeed(date)) : generateRound(data, String(Math.random()),
    new Set([...store.discovered('real'), ...store.discovered('fake')]));
  const answers: boolean[] = [];
  const hint = store.takeSwipeHint();
  let index = 0;
  let selected = -1;
  let answeredAt = 0;
  let advancedAt = -Infinity;
  let activeKeys: ((event: KeyboardEvent) => void) | undefined;

  function choose(choice: number) {
    if (index !== answers.length || index >= questions.length) return;
    const q = questions[index];
    selected = choice;
    answers.push(choice === (q.type === 'single' ? Number(q.isReal) : q.answerIndex));
    answeredAt = performance.now();
    const lakes = questionEntries(q);
    for (const kind of ['real', 'fake'] as const)
      store.discover(kind, lakes.filter(l => ('id' in l) === (kind === 'real')).map(l => l.name));
    if (answers.length === questions.length) {
      if (daily && !practice) store.saveDaily(date, answers);
      store.recordPlay(answers);
    }
    render();
  }
  // The next card can place an answer button under the same thumb as “next”.
  function tapAnswer(choice: number) {
    if (performance.now() - advancedAt >= 300) choose(choice);
  }
  function next(fromKeyboard = false) {
    if (answers.length <= index || (!fromKeyboard && performance.now() - answeredAt < 300)) return;
    advancedAt = fromKeyboard ? -Infinity : performance.now();
    index++;
    selected = -1;
    render();
  }
  function render() {
    app.replaceChildren();
    window.scrollTo(0, 0);
    activeKeys = undefined;
    if (index === questions.length) {
      result(questions, answers, mode, restart, number, practice);
      return;
    }
    const q = questions[index];
    const answered = index < answers.length;
    const top = el('div', 'game-head');
    top.append(el('span', '', mode), el('b', '', scoreRound(answers) + ' 点'));
    const dots = el('div', 'dots');
    dots.setAttribute('aria-hidden', 'true');
    questions.forEach((_, i) => dots.append(el('i', i < answers.length ? (answers[i] ? 'right' : 'wrong') : i === index ? 'current' : '')));
    app.append(top, el('b', '', 'Q' + (index + 1) + ' / 10'), dots);
    if (q.type === 'special') app.append(el('p', 'tag', 'ファイナル · 得点2倍'));
    const heading = q.type === 'special' ? q.special.prompt : prompts[q.type];
    app.append(el('h1', 'prompt', heading));
    const dock = el('div', 'dock');
    if (q.type === 'single') {
      const card = el('article', 'lake-card');
      card.append(lakeName(q.lake.name), el('p', '', '直訳：' + q.lake.ja));
      app.append(card);
      if (answered) card.append(stamp(q.isReal ? 'real' : 'fake'));
      else {
        enableSwipe(card, real => choose(Number(real)));
        if (hint && index === 0) app.append(el('p', 'hint', '→ 右スワイプで実在 ／ ← 左スワイプでフェイク（ボタンでもOK）'));
        dock.append(button('✗ フェイク', () => tapAnswer(0), 'btn negative'), button('✓ 実在', () => tapAnswer(1), 'btn positive'));
      }
    } else {
      const choices = el('div', 'choices');
      const spelling = q.type === 'special' && q.special.id === 'spelling';
      if (spelling) app.append(el('p', '', '直訳：' + questionEntries(q)[0].ja));
      q.options.forEach((option, i) => {
        const label = typeof option === 'string' ? option : option.name;
        const l = entries.get(label);
        const b = button('', () => tapAnswer(i), 'choice');
        b.disabled = answered;
        b.append(el('b', 'num', String(i + 1)), lakeName(label));
        if (l && !spelling) b.append(el('span', 'meta', '直訳：' + l.ja));
        if (answered) {
          let fact = i === q.answerIndex ? '✓ 正しい' : '✗ 誤り';
          if (l) fact = 'id' in l ? '✓ 実在 · ' + provinceLabel(l.province) : '✗ 架空';
          else if (spelling) fact = '✗ 架空（綴り違い）';
          b.append(el('span', 'meta', fact + (i === q.answerIndex ? ' ／ 正答' : '') + (i === selected ? ' ／ あなたの回答' : '')));
          if (i === q.answerIndex) {
            b.classList.add('correct-choice');
            b.append(stamp(l ? ('id' in l ? 'real' : 'fake') : 'correct'));
          } else if (i === selected) {
            b.classList.add('wrong-choice');
          }
        }
        choices.append(b);
      });
      app.append(choices);
    }
    const reveal = el('section', 'reveal');
    reveal.setAttribute('aria-live', 'polite');
    app.append(reveal);
    if (answered) {
      reveal.append(el('h2', '', answers[index] ? '正解！' : 'ざんねん…'));
      evidence(q, reveal);
      dock.append(button(index === 9 ? '結果を見る' : '次へ', () => next(), 'btn primary'));
      reveal.tabIndex = -1;
      reveal.focus({ preventScroll: true });
    }
    if (dock.childElementCount) app.append(dock);
    activeKeys = event => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
      const key = event.key.toLowerCase();
      if (answered && key === 'enter') {
        if ((event.target as Element)?.closest?.('a,button') && !(event.target as Element).closest('.dock')) return;
        event.preventDefault(); next(true);
      } else if (!answered && q.type === 'single' && ['arrowleft', 'f', 'arrowright', 'r'].includes(key)) {
        event.preventDefault(); choose(Number(key === 'arrowright' || key === 'r'));
      } else if (!answered && q.type !== 'single' && /^[1-4]$/.test(key) && Number(key) <= q.options.length) {
        event.preventDefault(); choose(Number(key) - 1);
      }
    };
  }
  return { render, key: (event: KeyboardEvent) => activeKeys?.(event) };
}

function evidence(q: Question, box: HTMLElement) {
  if (q.type !== 'single') {
    const ask = q.type === 'special' ? q.special.ask : q.type === 'pickReal' ? 'real' : 'fake';
    if (ask !== 'custom') {
      const answer = questionEntries(q)[q.answerIndex];
      box.append(summary(answer));
    }
    if (q.type === 'special') {
      box.append(el('p', 'note', q.special.explain));
      if (q.special.ask === 'custom') questionEntries(q).forEach(l => box.append(summary(l)));
    }
    return;
  }
  const l = q.lake;
  if ('id' in l) { box.append(details(l)); return; }
  box.append(el('p', '', 'カナダ地名データベースに該当なし（' + data.verifiedAt + ' 時点）'));
  if (l.rivals.length) box.append(el('h3', '', 'でも、こっちは実在'));
  l.rivals.slice(0, 2).forEach(name => box.append(summary(entries.get(name)!)));
  if (l.nearMisses.length) box.append(el('h3', '', 'ちなみに'));
  l.nearMisses.slice(0, 2).forEach(n => box.append(el('p', '', n.name + '（' + featureLabel(n.concise) + '・' + provinceLabel(n.province) + '）は実在')));
}

function stamp(kind: 'real' | 'fake' | 'correct') {
  const labels = { real: ['OFFICIAL', '実在'], fake: ['FAKE', '架空'], correct: ['CORRECT', '正答'] };
  const [english, japanese] = labels[kind];
  const mark = el('span', kind === 'fake' ? 'stamp fake' : 'stamp', english);
  mark.append(el('small', '', japanese));
  return mark;
}
