const root = document.documentElement;
const theme = document.querySelector('.theme');
const deck = document.querySelector('.deck');
const cards = [...deck.querySelectorAll('.card')];
const controls = document.querySelector('.controls');
const statusText = document.querySelector('[role="status"]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const count = cards.length;
const wrap = n => ((n % count) + count) % count;
const offset = n => wrap(n + count / 2) - count / 2;
let selected = 0;
let position = 0;
let frame;
let drag;
let blockClick = false;

function setTheme(dark) {
  root.classList.toggle('dark', dark);
  theme.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式');
}

try {
  setTheme(localStorage.getItem('portfolio-theme') === 'dark');
} catch {
  setTheme(false);
}
theme.hidden = false;
theme.addEventListener('click', () => {
  setTheme(!root.classList.contains('dark'));
  try {
    localStorage.setItem('portfolio-theme', root.classList.contains('dark') ? 'dark' : 'light');
  } catch { /* The theme still works when storage is disabled. */ }
});

const pages = cards.map((card, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', '切换到' + card.querySelector('h2').textContent);
  button.addEventListener('click', () => select(i));
  controls.querySelector('.pages').append(button);
  return button;
});

// Place each card at the closest copy of its index on the circular track.
function paint(value) {
  position = value;
  cards.forEach((card, i) => {
    const x = offset(i - position);
    const distance = Math.abs(x);
    card.style.setProperty('--x', x);
    card.style.setProperty('--depth', Math.min(distance, 1.5));
    card.style.zIndex = Math.round(100 - distance * 40);
    card.style.opacity = Math.max(0, Math.min(1, (1.7 - distance) / .7));
    card.style.visibility = distance >= 1.7 ? 'hidden' : 'visible';
  });
}

function select(index, animate = true) {
  cancelAnimationFrame(frame);
  selected = wrap(index);
  cards.forEach((card, i) => {
    const active = i === selected;
    card.classList.toggle('current', active);
    card.querySelector('a').tabIndex = active ? 0 : -1;
    if (active) pages[i].setAttribute('aria-current', 'true');
    else pages[i].removeAttribute('aria-current');
  });
  const current = cards[selected];
  statusText.textContent = `第 ${selected + 1} 个项目，共 ${count} 个，${current.querySelector('h2').textContent}`;
  if (deck.contains(document.activeElement)) current.querySelector('a').focus({ preventScroll: true });

  const start = position;
  const delta = offset(selected - start);
  if (!animate || reducedMotion.matches || delta === 0) return paint(selected);
  const begin = performance.now();
  function tick(now) {
    const t = Math.max(0, Math.min(1, (now - begin) / 450));
    if (t === 1) return paint(selected);
    paint(start + delta * (1 - (1 - t) ** 4));
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
}

controls.querySelector('.previous').addEventListener('click', () => select(selected - 1));
controls.querySelector('.next').addEventListener('click', () => select(selected + 1));
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || drag) return;
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    select(selected + (event.key === 'ArrowRight' ? 1 : -1));
  }
});

deck.addEventListener('click', event => {
  if (blockClick && event.detail) {
    event.preventDefault();
    return;
  }
  const card = event.target.closest('.card');
  if (!card || event.target.closest('a')) return;
  const index = cards.indexOf(card);
  if (index !== selected) select(index);
  else card.querySelector('a').click();
});

deck.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary) return;
  blockClick = false;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width: cards[0].offsetWidth };
});

deck.addEventListener('pointermove', event => {
  if (event.pointerId !== drag?.id) return;
  const dx = event.clientX - drag.x;
  if (!blockClick) {
    if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
    blockClick = true;
    drag.start = position;
    cancelAnimationFrame(frame);
    deck.setPointerCapture(drag.id);
    deck.classList.add('dragging');
  }
  paint(drag.start - Math.max(-1, Math.min(1, dx / drag.width)));
});

// A native fling can consume the first tap after a horizontal swipe.
deck.addEventListener('touchmove', event => {
  if (drag && blockClick && event.touches.length === 1 && event.cancelable) event.preventDefault();
}, { passive: false });

function finishDrag(event) {
  if (event.pointerId !== drag?.id) return;
  const dx = drag.x - event.clientX;
  const advance = event.type === 'pointerup' && Math.abs(dx) > drag.width * .13;
  drag = null;
  deck.classList.remove('dragging');
  if (blockClick) select(selected + (advance ? Math.sign(dx) : 0));
}
window.addEventListener('pointerup', finishDrag);
window.addEventListener('pointercancel', finishDrag);

// Ignore the inertial tail of a horizontal trackpad gesture.
let wheelDistance = 0;
let wheelReset;
deck.addEventListener('wheel', event => {
  if (drag || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
  event.preventDefault();
  clearTimeout(wheelReset);
  wheelReset = setTimeout(() => { wheelDistance = 0; }, 160);
  if (Math.abs(wheelDistance) >= 36) return;
  wheelDistance += event.deltaX;
  if (Math.abs(wheelDistance) >= 36) select(selected + Math.sign(wheelDistance));
}, { passive: false });

root.classList.add('ready');
controls.hidden = false;
select(0, false);
