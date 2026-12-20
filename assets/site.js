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

async function countHomepageView() {
  if (location.origin !== 'https://l1fesu.github.io' ||
      !['/', '/index.html'].includes(location.pathname)) return;

  try {
    // Use the same Busuanzi page counter for both homepage URLs.
    const response = await fetch('https://bsz.iirose.cn/api', {
      method: 'POST',
      headers: { 'x-bsz-referer': location.origin + '/' },
      referrerPolicy: 'origin',
      credentials: 'omit',
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error('Counter request failed');
    const { success, data } = await response.json();
    if (!success || !Number.isSafeInteger(data?.page_pv) || data.page_pv < 0) {
      throw new Error('Invalid page view count');
    }
    console.info('Homepage views:', data.page_pv);
  } catch {
    console.warn('Homepage view count unavailable.');
  }
}

countHomepageView();
