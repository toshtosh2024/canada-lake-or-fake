import { el } from './common';

export function enableSwipe(card: HTMLElement, answer: (real: boolean) => void) {
  const overlay = el('span', 'overlay');
  overlay.setAttribute('aria-hidden', 'true');
  card.append(overlay);
  let drag: { id: number; x: number; y: number; time: number } | undefined;
  function reset() {
    drag = undefined;
    card.style.transform = '';
    card.classList.remove('dragging');
    overlay.textContent = '';
  }
  card.onpointerdown = event => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
    card.setPointerCapture(event.pointerId);
    card.classList.add('dragging');
  };
  card.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    card.style.transform = `translateX(${dx * .55}px) rotate(${dx * .035}deg)`;
    overlay.textContent = Math.abs(dx) < 8 ? '' : dx > 0 ? '✓ 実在' : '✗ フェイク';
    overlay.classList.toggle('fake', dx < 0);
  };
  card.onpointerup = event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    const speed = Math.abs(dx) / Math.max(1, event.timeStamp - drag.time);
    reset();
    if (Math.abs(dx) > Math.abs(dy) && (Math.abs(dx) > card.offsetWidth * .3 || (Math.abs(dx) > 24 && speed > .6)))
      answer(dx > 0);
  };
  card.onlostpointercapture = card.onpointercancel = reset;
}
