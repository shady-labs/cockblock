import { byId, dialog, dialogBody, escape, button, option } from './elements.mjs';

let toastTimer;
function toast(message, error = false) {
  clearTimeout(toastTimer);
  const node = byId('toast');
  node.textContent = message;
  node.classList.toggle('error', error);
  node.hidden = false;
  toastTimer = setTimeout(() => { node.hidden = true; }, 5000);
}

function modal(heading, html, save) {
  byId('dialog-title').textContent = heading;
  dialogBody.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  const form = dialogBody.querySelector('form');
  if (!form || !save) return;
  const message = dialogBody.querySelector('.error-message');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    if (message) message.hidden = true;
    try { await save(new FormData(form)); }
    catch (error) {
      if (message) {
        message.textContent = error.message;
        message.hidden = false;
      } else toast(error.message, true);
    } finally { submit.disabled = false; }
  });
}

const formError = '<p class="error-message" role="alert" hidden></p>';
const footer = label => '<div class="actions end">' + button('close-modal', 'Cancel', 'quiet') +
  '<button class="button primary" type="submit">' + escape(label) + '</button></div>';
const selectOptions = (options, current) => Object.entries(options).map(([value, label]) => option(value, label, current)).join('');


export { footer, formError, modal, selectOptions, toast };
