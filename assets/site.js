const root = document.documentElement;
const theme = document.querySelector('.theme');
const views = document.querySelector('.views');
const buttons = views.querySelectorAll('button');

function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch { /* The controls also work without persistent storage. */ }
}

function setTheme(dark) {
  root.classList.toggle('dark', dark);
  theme.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式');
}

function setView(view) {
  root.classList.toggle('list', view === 'list');
  for (const button of buttons) {
    button.setAttribute('aria-pressed', button.dataset.view === view);
  }
}

try {
  setTheme(localStorage.getItem('portfolio-theme') === 'dark');
  if (localStorage.getItem('portfolio-view') === 'list') setView('list');
} catch { /* Keep the default light gallery. */ }

theme.hidden = views.hidden = false;
theme.addEventListener('click', () => {
  const dark = !root.classList.contains('dark');
  setTheme(dark);
  save('portfolio-theme', dark ? 'dark' : 'light');
});

for (const button of buttons) {
  button.addEventListener('click', () => {
    setView(button.dataset.view);
    save('portfolio-view', button.dataset.view);
  });
}
