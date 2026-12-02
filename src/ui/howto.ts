import { button, el } from './common';

export function howto() {
  const dialog = el('dialog', 'panel');
  dialog.setAttribute('aria-labelledby', 'how-title');
  const title = el('h2', '', '遊び方');
  title.id = 'how-title';
  dialog.append(title, el('p', '', '湖名と直訳を読んで、カナダに実在する湖かどうかを当てよう。'),
    el('p', '', '単発問題は左がフェイク、右が実在。ボタンのほか、左右のスワイプや ← / F・→ / R キーでも回答できます。'),
    el('p', '', '選択問題は番号（1〜4）で回答。種明かしを読んだら Enter で次へ。全10問、連続正解でボーナス、最終問題は得点2倍です。'),
    el('p', '', 'デイリーは日本時間の午前0時に更新。最初の成績を記録します。出会った湖は正誤にかかわらず図鑑に載ります。'),
    button('閉じる', () => dialog.close(), 'btn primary'));
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
}
