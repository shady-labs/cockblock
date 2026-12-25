import { readGuide } from '../shared/http';

const button = document.querySelector<HTMLButtonElement>('[data-copy-guide]');
button?.addEventListener('click', async () => {
  const status = button.nextElementSibling;
  if (!status) return;
  try {
    await navigator.clipboard.writeText(await readGuide());
    status.textContent = 'Copied Markdown';
  } catch { status.textContent = 'Open View Markdown to copy manually.'; }
});
for (const block of document.querySelectorAll('main pre')) {
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'button secondary compact';
  copy.textContent = 'Copy code';
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(block.textContent ?? ''); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Select code to copy'; }
  });
  block.after(copy);
}
