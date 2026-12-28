const root = document.documentElement;
const button = document.querySelector('#theme-toggle');
const systemDark = matchMedia('(prefers-color-scheme: dark)');

function readSaved() {
  try {
    return localStorage.getItem('theme');
  } catch {
    return null;
  }
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  button.textContent = theme === 'dark' ? '라이트 모드' : '다크 모드';
}

applyTheme(root.dataset.theme);

button.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(theme);
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // 저장할 수 없으면 이번 페이지에만 적용한다.
  }
});

// 직접 고른 적이 없으면 시스템 설정 변화를 따른다.
systemDark.addEventListener('change', (event) => {
  if (!readSaved()) applyTheme(event.matches ? 'dark' : 'light');
});
