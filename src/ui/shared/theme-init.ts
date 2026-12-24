try {
  document.documentElement.dataset.theme = localStorage.getItem('overline.theme') === 'light' ? 'light' : 'graphite';
} catch { /* Keep the default theme when storage is unavailable. */ }
