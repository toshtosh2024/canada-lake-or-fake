import './styles.css';
import { app } from './ui/common';
import { title } from './ui/title';
import { checker } from './ui/checker';
import { zukan } from './ui/zukan';
import { startGame } from './ui/game';

type Session = ReturnType<typeof startGame>;
const sessions = new Map<string, Session>();
let current: Session | undefined;
function route() {
  const path = location.hash || '#/';
  current = undefined;
  app.replaceChildren();
  window.scrollTo(0, 0);
  document.body.classList.toggle('playing', path === '#/daily' || path === '#/play');
  if (path === '#/daily' || path === '#/play') {
    function restart() {
      current = startGame(path === '#/daily', restart);
      sessions.set(path, current);
      current.render();
    }
    current = sessions.get(path);
    if (current) current.render();
    else restart();
  } else if (path === '#/checker') checker();
  else if (path === '#/zukan') zukan();
  else title();
}
// A deliberate start from the title opens a new round. Back/forward restores the session.
app.addEventListener('click', event => {
  const href = (event.target as Element).closest('a')?.hash;
  if (href === '#/play' || href === '#/daily') sessions.delete(href);
});
window.addEventListener('hashchange', route);
window.addEventListener('keydown', e => current?.key(e));
if (!location.hash) history.replaceState(null, '', '#/');
route();
