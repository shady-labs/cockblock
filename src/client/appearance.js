const themeKey = 'overline.theme';

function savedTheme() {
  try {
    return localStorage.getItem(themeKey) === 'graphite' ? 'graphite' : 'light';
  } catch {
    return 'light';
  }
}

document.documentElement.dataset.theme = savedTheme();
